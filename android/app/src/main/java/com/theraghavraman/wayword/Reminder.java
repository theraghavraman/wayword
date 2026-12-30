package com.theraghavraman.wayword;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

/** One quiet notification a day, made by the phone itself. It stays away on days that already had a lesson. */
public class Reminder extends BroadcastReceiver {
    private static final String CHANNEL = "reminder";
    private static final String RING = "com.theraghavraman.wayword.REMIND";
    private static final int ID = 1;

    private static SharedPreferences store(Context c) {
        return c.getSharedPreferences("reminder", Context.MODE_PRIVATE);
    }

    /** last: the day of the last lesson, as 2026-12-31, or empty. */
    static void set(Context c, boolean on, int hour, int minute, String title, String text, String last) {
        store(c).edit().putBoolean("on", on).putInt("hour", hour).putInt("minute", minute)
            .putString("title", title).putString("text", text).putString("last", last).apply();
        if (last.equals(today())) c.getSystemService(NotificationManager.class).cancel(ID);
        plan(c);
    }

    static boolean allowed(Context c) {
        return Build.VERSION.SDK_INT < 33
            || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    private static String today() {
        return day(0);
    }

    private static String day(int offset) {
        Calendar at = Calendar.getInstance();
        at.add(Calendar.DAY_OF_MONTH, offset);
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(at.getTime());
    }

    /** Asks for the next alarm. It is not exact, so Android can group it with others and no special permission is needed. */
    private static void plan(Context c) {
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(c, 0, new Intent(c, Reminder.class).setAction(RING),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        SharedPreferences s = store(c);
        if (!s.getBoolean("on", false)) {
            alarms.cancel(ring);
            return;
        }
        Calendar at = Calendar.getInstance();
        at.set(Calendar.HOUR_OF_DAY, s.getInt("hour", 19));
        at.set(Calendar.MINUTE, s.getInt("minute", 0));
        at.set(Calendar.SECOND, 0);
        if (at.getTimeInMillis() <= System.currentTimeMillis()) at.add(Calendar.DAY_OF_MONTH, 1);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), ring);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        // Alarms are forgotten when the phone restarts or the app is updated, and move when the clock does: Android then calls this too.
        if (RING.equals(intent.getAction())) show(c);
        plan(c);
    }

    private static void show(Context c) {
        SharedPreferences s = store(c);
        if (!s.getBoolean("on", false) || !allowed(c) || today().equals(s.getString("last", ""))) return;
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel(CHANNEL, c.getString(R.string.reminder_channel),
            NotificationManager.IMPORTANCE_DEFAULT);
        channel.setSound(null, null);
        manager.createNotificationChannel(channel);
        // The title was written after the last lesson and may count the days in motion. After a missed day that count is no longer true.
        String title = day(-1).equals(s.getString("last", "")) ? s.getString("title", "") : "";
        if (title.isEmpty()) title = c.getString(R.string.reminder_title);
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_IMMUTABLE);
        manager.notify(ID, new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_reminder)
            .setColor(0xFFD4145A).setContentTitle(title)
            .setContentText(s.getString("text", "")).setContentIntent(open).setAutoCancel(true).build());
    }
}
