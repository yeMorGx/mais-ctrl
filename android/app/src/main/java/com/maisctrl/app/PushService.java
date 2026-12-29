package com.maisctrl.app;

import android.app.NotificationManager;

import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/** Recebe os avisos mandados pelo servidor e mostra na barra, com o app aberto ou fechado. */
public class PushService extends FirebaseMessagingService {
    @Override public void onMessageReceived(RemoteMessage message) {
        Map<String, String> d = message.getData();
        String title = d.get("title"), body = d.get("body"), tag = d.get("tag");
        if (title == null) return;
        Notices.channels(this);
        int code = tag == null ? title.hashCode() : tag.hashCode();
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, Notices.ALERTS).setSmallIcon(R.drawable.ic_aviso).setColor(0xFF1FD18A).setAutoCancel(true)
            .setContentTitle(title).setContentText(body).setStyle(new NotificationCompat.BigTextStyle().bigText(body)).setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(Notices.open(this, path(d.get("path")), code));
        if (d.get("action") != null) b.addAction(0, d.get("action"), Notices.open(this, path(d.get("action_path")), code + 1));
        NotificationManager bar = Notices.manager(this);
        bar.notify(tag == null ? title : tag, 10, b.build());
    }

    private static String path(String p) { return p != null && p.startsWith("/") ? p : "/dashboard"; }

    @Override public void onNewToken(String token) {
        Runnable changed = PhonePlugin.tokenChanged;
        if (changed != null) changed.run();
    }
}
