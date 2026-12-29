package com.maisctrl.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationCompat;

/** O celular ligou, ou o app foi atualizado: volta com a localização de quem deixou ligada. */
public class WakeReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent intent) {
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) return;
        // Sem a permissão "o tempo todo", o Android recusa a localização a partir daqui; ela volta quando a pessoa abrir o app.
        if (LocationService.background(c)) LocationService.refresh(c);
        Store s = new Store(c);
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) && "1".equals(s.get("updating"))) {
            s.set("updating", "");
            Notices.channels(c);
            Notices.manager(c).notify(Notices.UPDATED, new NotificationCompat.Builder(c, Notices.ALERTS).setSmallIcon(R.drawable.ic_aviso).setColor(0xFF1FD18A).setAutoCancel(true)
                .setContentTitle(s.say("MaisCtrl atualizado", "MaisCtrl updated")).setContentText(s.say("Toque para abrir a nova versão.", "Tap to open the new version.")).setContentIntent(Notices.open(c, "/dashboard", 14)).build());
        }
    }
}
