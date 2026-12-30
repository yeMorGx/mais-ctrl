package com.maisctrl.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import java.util.Locale;

/** Os avisos do app na barra do celular. */
final class Notices {
    static final String ALERTS = "avisos", LOCATION = "localizacao";
    static final int COUPLE = 1, DRIVE = 2, UPDATED = 3, STILL = 4;

    private Notices() {}

    static NotificationManager manager(Context c) { return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); }

    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        Store s = new Store(c);
        manager(c).createNotificationChannel(new NotificationChannel(ALERTS, s.say("Contas e avisos", "Bills and alerts"), NotificationManager.IMPORTANCE_HIGH));
        NotificationChannel quiet = new NotificationChannel(LOCATION, s.say("Localização em uso", "Location in use"), NotificationManager.IMPORTANCE_LOW);
        quiet.setShowBadge(false);
        manager(c).createNotificationChannel(quiet);
    }

    /** Abre o app numa tela do site. */
    static PendingIntent open(Context c, String path, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("com.maisctrl.app://abrir" + path), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Contagem de km ligada e o carro parado há muito tempo. */
    static Notification still(Context c, Store s) {
        return new NotificationCompat.Builder(c, ALERTS).setSmallIcon(R.drawable.ic_aviso).setColor(0xFF1FD18A).setAutoCancel(true)
            .setContentTitle(s.say("Esqueceu de encerrar o turno?", "Forgot to end your shift?"))
            .setContentText(s.say("A contagem de km está ligada e você está parado há 2 horas.", "Mileage is still counting and you have not moved for 2 hours."))
            .setContentIntent(open(c, "/corridas?encerrar=1", 14)).build();
    }

    private static PendingIntent act(Context c, String action) {
        return PendingIntent.getService(c, action.hashCode(), new Intent(c, LocationService.class).setAction(action), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static NotificationCompat.Builder ongoing(Context c, int color) {
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, LOCATION).setSmallIcon(R.drawable.ic_aviso).setColor(color).setOngoing(true).setOnlyAlertOnce(true).setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW).setCategory(NotificationCompat.CATEGORY_SERVICE).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE);
        return b;
    }

    static Notification couple(Context c, Store s) {
        boolean on = s.coupleOn();
        String name = s.get("couple.name");
        NotificationCompat.Builder b = ongoing(c, 0xFFFF8F78)
            .setContentTitle(on ? s.say(name + " pode ver onde você está", name + " can see where you are") : s.say("Parando sua localização", "Turning off your location"))
            .setContentText(on ? s.say("Localização ligada no Couple.", "Location is on in Couple.") : s.say("Esperando a internet para apagar sua posição.", "Waiting for a connection to erase your position."))
            .setContentIntent(open(c, "/mais2/lugares", 11));
        if (on) b.addAction(0, s.say("Parar", "Stop"), act(c, LocationService.STOP_COUPLE)).addAction(0, s.say("Abrir o mapa", "Open the map"), open(c, "/mais2/lugares", 11));
        return b.build();
    }

    static String km(double meters) { return String.format(new Locale("pt", "BR"), "%.1f km", meters / 1000); }
    static String time(long ms) { long min = ms / 60_000; return min < 60 ? min + " min" : String.format(Locale.US, "%dh%02d", min / 60, min % 60); }

    static Notification drive(Context c, Store s) {
        Trip t = s.trip();
        String done = km(t.meters) + s.say(" em ", " in ") + time(t.elapsed(System.currentTimeMillis()));
        double cost = 0;
        try { cost = Double.parseDouble(s.get("drive.cost")) * t.meters / 1000; } catch (NumberFormatException none) { /* bicicleta, ou falta o consumo */ }
        NotificationCompat.Builder b = ongoing(c, 0xFF1FD18A)
            .setContentTitle((t.running() ? s.say("Rodando: ", "Driving: ") : s.say("Pausado: ", "Paused: ")) + done)
            .setContentIntent(open(c, "/corridas", 12));
        if (cost > 0) b.setContentText(s.get("drive.fuel") + s.say(" até agora: ", " so far: ") + String.format(new Locale("pt", "BR"), "R$ %,.2f", cost));
        return b.addAction(0, t.running() ? s.say("Pausar", "Pause") : s.say("Continuar", "Resume"), act(c, t.running() ? LocationService.PAUSE : LocationService.RESUME))
            .addAction(0, s.say("Encerrar", "Finish"), open(c, "/corridas?encerrar=1", 13)).build();
    }
}
