package com.theraghavraman.wayword;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Shows the bundled web app and gives it speech, the microphone, the Back button and matching system bars. */
public class MainActivity extends Activity {
    // Google reserves this host for in-app content, so it never reaches the network. Progress is stored
    // against this address: changing it would make existing progress disappear.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/index.html";
    private static final int REQ_MIC = 1;
    private static final int REQ_NOTIFY = 2;
    private static final int REQ_FILE = 3;
    private static final int OLDEST_WEBVIEW = 111;

    private final Bars bars = new Bars();
    private FrameLayout root;
    private WebView webView;

    private volatile TextToSpeech tts;
    private volatile boolean ttsReady;
    private SpeechRecognizer recognizer;
    private Saves saves;
    private String micLanguage;
    private boolean micOnline;
    private int micRequest;
    private SyncFile sync;
    // One file job after the other, so a read never meets a half finished write.
    private final ExecutorService fileWork = Executors.newSingleThreadExecutor();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        root = new FrameLayout(this);
        root.setBackground(bars);
        setContentView(root);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        if (Build.VERSION.SDK_INT >= 29) {
            getWindow().setStatusBarContrastEnforced(false);
            getWindow().setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
        }
        warnIfWebViewIsOld();
        saves = new Saves(new File(getFilesDir(), "save"));
        sync = new SyncFile(this);
        // Android 16 no longer calls onBackPressed for apps that target it.
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        tts = new TextToSpeech(this, status -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            js("window.dispatchEvent(new Event('wayword-voices'))");
        });
        buildWebView();
        webView.loadUrl(START_URL);
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void buildWebView() {
        webView = new WebView(this);
        webView.setBackgroundColor(Color.TRANSPARENT);
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        root.requestApplyInsets();

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        // Follow the phone's text size, up to the point where the line map still fits.
        s.setTextZoom(Math.min(130, Math.round(getResources().getConfiguration().fontScale * 100)));

        webView.addJavascriptInterface(new Bridge(), "WaywordNative");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return HOST.equals(uri.getHost()) ? asset(uri.getPath()) : null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (HOST.equals(request.getUrl().getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                } catch (ActivityNotFoundException ignored) { }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Android closed the page to free memory. Rebuild it: an unfinished lesson resumes from its last step.
                root.removeView(view);
                view.destroy();
                if (view == webView && !isFinishing()) {
                    buildWebView();
                    webView.loadUrl(START_URL);
                }
                return true;
            }
        });
    }

    private WebResourceResponse asset(String path) {
        if (path == null || path.equals("/")) path = "/index.html";
        String type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript"
            : path.endsWith(".css") ? "text/css" : path.endsWith(".svg") ? "image/svg+xml"
            : path.endsWith(".png") ? "image/png" : "application/octet-stream";
        // Always read from the APK, so an app update never shows old files.
        Map<String, String> headers = Collections.singletonMap("Cache-Control", "no-store");
        try {
            return new WebResourceResponse(type, type.equals("image/png") ? null : "utf-8", 200, "OK", headers,
                getAssets().open("web" + path));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers,
                new ByteArrayInputStream(new byte[0]));
        }
    }

    private void warnIfWebViewIsOld() {
        PackageInfo info = WebView.getCurrentWebViewPackage();
        if (info == null || info.versionName == null) return;
        try {
            if (Integer.parseInt(info.versionName.split("\\.")[0]) < OLDEST_WEBVIEW) {
                Toast.makeText(this, R.string.old_webview, Toast.LENGTH_LONG).show();
            }
        } catch (NumberFormatException ignored) { }
    }

    private void js(String code) {
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(code, null);
        });
    }

    /** The page closes its dialog, leaves the lesson or returns to the line. If it has nothing to close, leave the app. */
    private void goBack() {
        if (webView != null) webView.evaluateJavascript("window.waywordBack ? window.waywordBack() : false", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    /** Android 12 and earlier. Later versions use the callback registered in onCreate. */
    @Override
    @SuppressLint("GestureBackNavigation")
    public void onBackPressed() {
        goBack();
    }

    /* ---------- the progress file shared by two phones ---------- */

    private interface FileJob {
        String run() throws IOException;
    }

    /** Files in Drive can take a while, so they are never touched on the main thread. The page gets { text } or { error }. */
    private void fileJob(FileJob job) {
        fileWork.execute(() -> {
            JSONObject out = new JSONObject();
            try {
                try {
                    out.put("text", job.run());
                } catch (IOException | RuntimeException e) { // moved, deleted, no access, or the Drive app is gone
                    out.put("error", "file");
                }
            } catch (JSONException ignored) { }
            synced(out);
        });
    }

    private void synced(JSONObject out) {
        // These two characters are allowed in JSON but not in older JavaScript text.
        js("window.waywordSync && window.waywordSync(" + out.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ")");
    }

    private void syncError(String what) {
        try {
            synced(new JSONObject().put("error", what));
        } catch (JSONException ignored) { }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != REQ_FILE) return;
        Uri uri = data == null ? null : data.getData();
        if (result != RESULT_OK || uri == null) {
            syncError("cancelled");
            return;
        }
        fileJob(() -> {
            sync.choose(uri);
            return "";
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null) tts.stop();
        // The microphone permission dialog also pauses the activity; nothing is being recorded at that point.
        if (recognizer != null) {
            closeRecognizer();
            heard(null, "nothing");
        }
    }

    @Override
    protected void onDestroy() {
        closeRecognizer();
        fileWork.shutdown();
        if (tts != null) tts.shutdown();
        root.removeAllViews();
        webView.destroy();
        webView = null;
        super.onDestroy();
    }

    /** Some voices are made on a server. If the phone also has one of its own for this language, use that. */
    private void preferPhoneVoice(Locale locale) {
        try {
            Voice now = tts.getVoice();
            if (now == null || !now.isNetworkConnectionRequired()) return;
            for (Voice v : tts.getVoices()) {
                if (!v.isNetworkConnectionRequired() && v.getLocale().getLanguage().equals(locale.getLanguage())
                    && !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) {
                    tts.setVoice(v);
                    return;
                }
            }
        } catch (RuntimeException ignored) { } // some speech engines cannot list their voices
    }

    /* ---------- microphone ---------- */

    /** Without online, only recognition that runs on the phone itself is used, so the recording never leaves it. */
    private void startListening(String language, int request, boolean online) {
        micLanguage = language;
        micOnline = online;
        micRequest = request;
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
            return;
        }
        listen(language, online, onPhone());
    }

    private boolean onPhone() {
        return Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this);
    }

    private void listen(String language, boolean online, boolean onPhone) {
        closeRecognizer();
        if (onPhone && Build.VERSION.SDK_INT >= 31) recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
        else if (online && SpeechRecognizer.isRecognitionAvailable(this)) recognizer = SpeechRecognizer.createSpeechRecognizer(this);
        else {
            heard(null, "unavailable");
            return;
        }
        recognizer.setRecognitionListener(new RecognitionListener() {
            @Override
            public void onResults(Bundle results) {
                List<String> said = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                closeRecognizer();
                heard(said, "nothing");
            }

            @Override
            public void onError(int error) {
                closeRecognizer();
                // Codes 12 and 13: the phone does not know this language, or has not downloaded it.
                if (onPhone && (error == 12 || error == 13)) {
                    if (online) listen(language, true, false);
                    else heard(null, "language");
                    return;
                }
                heard(null, error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "not-allowed"
                    : error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                    ? "nothing" : "unavailable");
            }

            @Override public void onReadyForSpeech(Bundle params) { }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float rms) { }
            @Override public void onBufferReceived(byte[] buffer) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onPartialResults(Bundle partial) { }
            @Override public void onEvent(int type, Bundle params) { }
        });
        recognizer.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5));
    }

    private void closeRecognizer() {
        if (recognizer == null) return;
        recognizer.destroy();
        recognizer = null;
    }

    private void heard(List<String> said, String error) {
        try {
            JSONObject out = new JSONObject();
            if (said != null && !said.isEmpty()) out.put("heard", new JSONArray(said));
            else out.put("error", error);
            js("window.waywordHeard && window.waywordHeard(" + micRequest + "," + out + ")");
        } catch (JSONException ignored) { }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == REQ_NOTIFY && !Reminder.allowed(this)) js("window.waywordNoReminder && window.waywordNoReminder()");
        if (code != REQ_MIC || micLanguage == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) startListening(micLanguage, micRequest, micOnline);
        else heard(null, "not-allowed");
    }

    /** Called from the page as window.WaywordNative. These run off the main thread. */
    private class Bridge {
        @JavascriptInterface
        public boolean hasVoice(String language) {
            TextToSpeech t = tts;
            return ttsReady && t != null
                && t.isLanguageAvailable(Locale.forLanguageTag(language)) >= TextToSpeech.LANG_AVAILABLE;
        }

        @JavascriptInterface
        public void speak(String text, String language, float rate) {
            runOnUiThread(() -> {
                if (isFinishing()) return;
                Locale locale = Locale.forLanguageTag(language);
                if (!ttsReady || tts.setLanguage(locale) < TextToSpeech.LANG_AVAILABLE) {
                    Toast.makeText(MainActivity.this, getString(R.string.no_voice,
                        locale.getDisplayLanguage(Locale.ENGLISH)), Toast.LENGTH_LONG).show();
                    return;
                }
                preferPhoneVoice(locale);
                tts.setSpeechRate(rate);
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "wayword");
            });
        }

        @JavascriptInterface
        public void hush() {
            TextToSpeech t = tts;
            if (ttsReady && t != null) t.stop();
        }

        @JavascriptInterface
        public boolean canListen() {
            return onPhone();
        }

        @JavascriptInterface
        public boolean canListenOnline() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        /* Progress, kept in the app's private folder. */

        @JavascriptInterface
        public String loadText(String name) {
            return saves.read(name);
        }

        @JavascriptInterface
        public boolean saveText(String name, String text) {
            return saves.write(name, text);
        }

        @JavascriptInterface
        public boolean removeText(String name) {
            return saves.remove(name);
        }

        @JavascriptInterface
        public void listen(String language, int request, boolean online) {
            runOnUiThread(() -> startListening(language, request, online));
        }

        /* The daily reminder. */

        @JavascriptInterface
        public void setReminder(boolean on, int hour, int minute, String title, String text, String last) {
            Reminder.set(MainActivity.this, on, hour, minute, title, text, last);
            if (on && Build.VERSION.SDK_INT >= 33 && !Reminder.allowed(MainActivity.this)) {
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY));
            }
        }

        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(
                new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }

        /* The progress file shared by two phones. Answers arrive in window.waywordSync. */

        @JavascriptInterface
        public String syncName() {
            return sync.name();
        }

        @JavascriptInterface
        public void syncPick(boolean make) {
            runOnUiThread(() -> {
                try {
                    startActivityForResult(SyncFile.picker(make), REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    syncError("file");
                }
            });
        }

        @JavascriptInterface
        public void syncRead() {
            fileJob(sync::read);
        }

        @JavascriptInterface
        public void syncWrite(String text) {
            fileJob(() -> {
                sync.write(text);
                return "";
            });
        }

        @JavascriptInterface
        public void syncStop() {
            sync.stop();
        }

        /** Colours behind the status bar and the navigation bar, and whether their icons are dark. */
        @JavascriptInterface
        public void bars(String top, String bottom, boolean darkIcons) {
            int t = Color.parseColor(top), b = Color.parseColor(bottom);
            runOnUiThread(() -> {
                bars.set(t, b);
                if (Build.VERSION.SDK_INT >= 30) {
                    WindowInsetsController c = getWindow().getInsetsController();
                    int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    if (c != null) c.setSystemBarsAppearance(darkIcons ? light : 0, light);
                } else {
                    getWindow().setStatusBarColor(t);
                    getWindow().setNavigationBarColor(b);
                    getWindow().getDecorView().setSystemUiVisibility(!darkIcons ? 0
                        : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                }
            });
        }
    }

    /** Fills the top half of the window with one colour and the bottom half with another, behind the page. */
    private static class Bars extends Drawable {
        private final Paint paint = new Paint();
        private int top = Color.TRANSPARENT, bottom = Color.TRANSPARENT;

        void set(int t, int b) {
            top = t;
            bottom = b;
            invalidateSelf();
        }

        @Override
        public void draw(Canvas canvas) {
            android.graphics.Rect r = getBounds();
            paint.setColor(top);
            canvas.drawRect(r.left, r.top, r.right, r.centerY(), paint);
            paint.setColor(bottom);
            canvas.drawRect(r.left, r.centerY(), r.right, r.bottom, paint);
        }

        @Override public void setAlpha(int alpha) { }
        @Override public void setColorFilter(ColorFilter filter) { }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }
}
