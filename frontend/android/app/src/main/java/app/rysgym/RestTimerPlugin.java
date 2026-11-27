package app.rysgym;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Rest countdown as an ongoing notification, so it stays visible while another app is open.
 * The system draws the countdown itself (chronometer) and removes the notification when it
 * reaches zero (timeout) — nothing has to keep running in this app, which may be frozen.
 */
@CapacitorPlugin(name = "RestTimer")
public class RestTimerPlugin extends Plugin {
    private static final String CHANNEL = "rest_timer";
    private static final int ID = 4201;

    @PluginMethod
    public void start(PluginCall call) {
        Double endsAt = call.getDouble("endsAt");
        if (endsAt == null) { call.reject("endsAt is required"); return; }
        long end = endsAt.longValue();
        long left = end - System.currentTimeMillis();
        String title = call.getString("title", "");

        Context ctx = getContext();
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (left <= 0 || !NotificationManagerCompat.from(ctx).areNotificationsEnabled()) {
            nm.cancel(ID);
            call.resolve();
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            // Low importance: shows in the status bar and the shade, never makes a sound.
            NotificationChannel ch = new NotificationChannel(CHANNEL, call.getString("channel", title), NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        PendingIntent tap = open == null ? null
            : PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_rest)
            .setContentTitle(title)
            .setColor(0xFF7C3AED)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(true)
            .setWhen(end)
            .setUsesChronometer(true)
            .setChronometerCountDown(true)
            .setTimeoutAfter(left)
            .setCategory(Notification.CATEGORY_STOPWATCH)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(tap);
        // Android 16+: asks for the status-bar chip ("live update"). Older versions ignore it.
        b.getExtras().putBoolean("android.requestPromotedOngoing", true);
        nm.notify(ID, b.build());
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        ((NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE)).cancel(ID);
        call.resolve();
    }
}
