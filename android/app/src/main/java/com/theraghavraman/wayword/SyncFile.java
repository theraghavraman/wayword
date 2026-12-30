package com.theraghavraman.wayword;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** The one progress file that two phones share. It lives where the learner put it, for example in Google Drive.
 *  Wayword only talks to Android's file picker, so it needs neither internet access nor a storage permission. */
final class SyncFile {
    private static final int ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final int LARGEST = 20_000_000;
    private final ContentResolver files;
    private final SharedPreferences store;

    SyncFile(Context c) {
        files = c.getContentResolver();
        store = c.getSharedPreferences("sync", Context.MODE_PRIVATE);
    }

    static Intent picker(boolean make) {
        return new Intent(make ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType(make ? "application/json" : "*/*")
            .putExtra(Intent.EXTRA_TITLE, "wayword-progress.json")
            .addFlags(ACCESS | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
    }

    /** Remembers the chosen file, also after a restart of the phone. */
    void choose(Uri uri) {
        stop();
        files.takePersistableUriPermission(uri, ACCESS);
        String name = "wayword-progress.json";
        try (Cursor c = files.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) name = c.getString(0);
        } catch (RuntimeException ignored) { } // the name is only for show
        store.edit().putString("uri", uri.toString()).putString("name", name).apply();
    }

    String name() {
        return store.getString("name", "");
    }

    void stop() {
        String old = store.getString("uri", null);
        store.edit().clear().apply();
        if (old == null) return;
        try {
            files.releasePersistableUriPermission(Uri.parse(old), ACCESS);
        } catch (SecurityException ignored) { } // Android had already taken it back
    }

    private Uri uri() throws IOException {
        String u = store.getString("uri", null);
        if (u == null) throw new IOException("no file chosen");
        return Uri.parse(u);
    }

    String read() throws IOException {
        try (InputStream in = files.openInputStream(uri())) {
            if (in == null) throw new IOException("cannot be opened");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] part = new byte[65536];
            for (int n; (n = in.read(part)) > 0; ) {
                out.write(part, 0, n);
                if (out.size() > LARGEST) throw new IOException("not a progress file");
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    void write(String text) throws IOException {
        try (OutputStream out = files.openOutputStream(uri(), "wt")) { // t: cut off what an older, longer copy leaves behind
            if (out == null) throw new IOException("cannot be opened");
            out.write(text.getBytes(StandardCharsets.UTF_8));
        }
    }
}
