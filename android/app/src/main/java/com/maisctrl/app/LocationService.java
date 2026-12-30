package com.maisctrl.app;

import android.Manifest;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Localização com o app fechado. Serve ao mapa do casal e à contagem do +Driver, e só roda enquanto um dos dois está ligado.
 * O Android exige um aviso fixo na barra; é por ele que a pessoa para sem abrir o app.
 */
public class LocationService extends Service implements LocationListener {
    static final String STOP_COUPLE = "com.maisctrl.app.PARAR_MAPA", PAUSE = "com.maisctrl.app.PAUSAR", RESUME = "com.maisctrl.app.CONTINUAR";

    /** Avisa a tela aberta de que algo mudou por aqui. */
    interface Watcher { void changed(); }
    static volatile Watcher watcher;

    private static final long BEAT = 60_000, STILL_AFTER = 4 * 60_000;
    /** Sem sinal novo há mais que isso, não diz que a pessoa continua ali. */
    private static final long FRESH = 10 * 60_000;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService net = Executors.newSingleThreadExecutor();
    private Store store;
    private LocationManager locations;
    private PowerManager.WakeLock awake;
    private String mode = "";
    private int front;
    private long shownAt;

    private Where last, sent, still;
    private long lastAt, sentAt, movedAt;
    private boolean sending;

    /** Liga, atualiza ou desliga conforme o que está guardado. Devolve falso quando o Android não deixou. */
    static boolean refresh(Context c) {
        Store s = new Store(c);
        if (!s.coupleOn() && s.get("couple.quit").isEmpty() && !s.driving()) { c.stopService(new Intent(c, LocationService.class)); return true; }
        if (!allowed(c)) return false;
        try { ContextCompat.startForegroundService(c, new Intent(c, LocationService.class)); return true; }
        catch (RuntimeException refused) { return false; }
    }

    static boolean allowed(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean background(Context c) {
        return allowed(c) && (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED);
    }

    @Override public void onCreate() {
        super.onCreate();
        store = new Store(this);
        locations = (LocationManager) getSystemService(LOCATION_SERVICE);
        awake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "maisctrl:driver");
        awake.setReferenceCounted(false);
        Notices.channels(this);
        movedAt = System.currentTimeMillis();
        main.postDelayed(beat, BEAT);
    }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        String action = intent == null ? null : intent.getAction();
        if (action != null) {
            Trip t = store.trip();
            if (STOP_COUPLE.equals(action) && store.coupleOn()) store.coupleStop(true);
            else if (store.driving() && PAUSE.equals(action)) { t.pause(System.currentTimeMillis()); store.trip(t); }
            else if (store.driving() && RESUME.equals(action)) { t.start(System.currentTimeMillis()); store.trip(t); }
            tell();
        }
        apply();
        return START_STICKY;
    }

    private void apply() {
        boolean couple = store.coupleOn(), quitting = !store.get("couple.quit").isEmpty(), driving = store.driving();
        // Mesmo para encerrar, o Android exige que o aviso apareça primeiro.
        if (!show(couple || quitting, driving) || (!couple && !quitting && !driving)) { finish(); return; }
        listen();
        if (quitting) quit();
    }

    /** Um aviso segura o serviço; o outro, se houver, aparece ao lado. */
    private boolean show(boolean couple, boolean driving) {
        int wanted = driving ? Notices.DRIVE : Notices.COUPLE;
        try {
            if (front != 0 && front != wanted) Notices.manager(this).cancel(front);
            ServiceCompat.startForeground(this, wanted, driving ? Notices.drive(this, store) : Notices.couple(this, store),
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0);
            front = wanted;
            if (driving && couple) Notices.manager(this).notify(Notices.COUPLE, Notices.couple(this, store));
            else if (driving) Notices.manager(this).cancel(Notices.COUPLE);
            shownAt = System.currentTimeMillis();
            return true;
        } catch (RuntimeException refused) {
            // Sem a permissão "o tempo todo", o Android não deixa voltar sozinho. Volta quando a pessoa abrir o app.
            return false;
        }
    }

    private void finish() {
        locations.removeUpdates(this);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        Notices.manager(this).cancel(Notices.COUPLE);
        stopSelf();
    }

    /** Rodando, GPS o tempo todo. No mapa, GPS só enquanto a pessoa se move: parada, a rede basta e poupa bateria. */
    private void listen() {
        boolean driving = store.driving() && store.trip().running();
        String next = driving ? "drive" : !store.coupleOn() ? "none" : System.currentTimeMillis() - movedAt > STILL_AFTER ? "still" : "moving";
        if (driving) { if (!awake.isHeld()) awake.acquire(18 * 60 * 60_000L); } else if (awake.isHeld()) awake.release();
        if (next.equals(mode)) return;
        mode = next;
        locations.removeUpdates(this);
        if (next.equals("drive")) { ask(LocationManager.GPS_PROVIDER, 3_000); }
        else if (next.equals("moving")) { ask(LocationManager.GPS_PROVIDER, 10_000); ask(LocationManager.NETWORK_PROVIDER, 15_000); }
        else if (next.equals("still") && !ask(LocationManager.NETWORK_PROVIDER, 60_000)) ask(LocationManager.GPS_PROVIDER, 120_000);
    }

    private boolean ask(String provider, long every) {
        try {
            if (!locations.getAllProviders().contains(provider)) return false;
            locations.requestLocationUpdates(provider, every, 0, this, Looper.getMainLooper());
            return true;
        } catch (SecurityException | IllegalArgumentException refused) {
            return false;
        }
    }

    @Override public void onLocationChanged(Location at) {
        long now = System.currentTimeMillis();
        double accuracy = at.hasAccuracy() ? at.getAccuracy() : 100;
        if (store.driving() && LocationManager.GPS_PROVIDER.equals(at.getProvider())) {
            Trip t = store.trip();
            double before = t.meters;
            t.add(at.getLatitude(), at.getLongitude(), accuracy, at.hasSpeed() ? at.getSpeed() : -1, now);
            store.trip(t);
            if (Math.floor(before / 100) != Math.floor(t.meters / 100) && now - shownAt > 5_000) { redraw(); tell(); }
        }
        if (!store.coupleOn()) return;
        // A rede e o GPS falam juntos. Um palpite pior logo depois de um bom só faria o ponto pular.
        if (last != null && now - lastAt < 30_000 && accuracy > last.accuracy * 2 && accuracy > 60) return;
        last = new Where(at.getLatitude(), at.getLongitude(), accuracy); lastAt = now;
        if (still == null || still.to(last) > Math.max(80, accuracy)) { still = last; movedAt = now; }
        listen();
        offer();
    }

    /** Quanto resta de bateria. Nulo carregando: aí não há o que avisar. */
    private Object battery() {
        BatteryManager b = (BatteryManager) getSystemService(BATTERY_SERVICE);
        int level = b == null ? -1 : b.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        return level < 0 || level > 100 || b.isCharging() ? JSONObject.NULL : level;
    }

    private void offer() {
        long now = System.currentTimeMillis();
        if (last == null || sending || !store.coupleOn() || now - lastAt > FRESH) return;
        Where next = last.settle(store.fixes());
        if (!Where.shouldSend(sent, sentAt, next, now)) return;
        sending = true;
        final String token = store.get("couple.token");
        net.execute(() -> {
            String answer = null;
            try {
                answer = call("couple_where_ping", new JSONObject().put("_token", token)
                    .put("_lat", Math.round(next.lat * 1e6) / 1e6).put("_lng", Math.round(next.lng * 1e6) / 1e6).put("_accuracy", Math.round(next.accuracy)).put("_battery", battery()));
            } catch (Exception offline) { /* tenta de novo no próximo sinal */ }
            final String got = answer;
            main.post(() -> {
                sending = false;
                if (got == null) return;
                sent = next; sentAt = now;
                // O servidor não reconhece mais: a pessoa parou em outro aparelho, ou o casal se desfez.
                if (got.trim().equals("false") && token.equals(store.get("couple.token"))) { store.coupleStop(false); tell(); apply(); }
            });
        });
    }

    /** Apaga a posição no servidor. Sem internet, insiste até conseguir. */
    private void quit() {
        final String token = store.get("couple.quit");
        if (token.isEmpty() || sending) return;
        sending = true;
        net.execute(() -> {
            boolean done = false;
            try { done = call("couple_where_quit", new JSONObject().put("_token", token)) != null; } catch (Exception offline) { /* o próximo minuto tenta de novo */ }
            final boolean gone = done;
            main.post(() -> {
                sending = false;
                if (gone && token.equals(store.get("couple.quit"))) { store.set("couple.quit", ""); last = null; sent = null; still = null; tell(); apply(); }
            });
        });
    }

    /** Nulo quando o servidor recusou ou a internet caiu. */
    private String call(String function, JSONObject body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(store.get("couple.url") + "/rest/v1/rpc/" + function).openConnection();
        try {
            c.setConnectTimeout(15_000); c.setReadTimeout(15_000);
            c.setRequestMethod("POST"); c.setDoOutput(true);
            c.setRequestProperty("apikey", store.get("couple.key"));
            c.setRequestProperty("Content-Type", "application/json");
            try (OutputStream out = c.getOutputStream()) { out.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
            if (c.getResponseCode() / 100 != 2) return null;
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream all = new ByteArrayOutputStream();
                byte[] part = new byte[256];
                for (int n; (n = in.read(part)) > 0; ) all.write(part, 0, n);
                return all.toString("UTF-8");
            }
        } finally { c.disconnect(); }
    }

    /** De minuto em minuto: confirma quem está parado, tenta de novo o que falhou e anda o relógio do aviso. */
    private final Runnable beat = new Runnable() {
        @Override public void run() {
            if (!store.get("couple.quit").isEmpty()) quit();
            listen();
            offer();
            if (store.driving()) { redraw(); tell(); watchShift(); } else movedShiftAt = 0;
            main.postDelayed(this, BEAT);
        }
    };

    /** Parado por 2 horas com a contagem ligada: avisa uma vez, até voltar a andar. */
    private double shiftMeters;
    private long movedShiftAt;
    private boolean warned;

    private void watchShift() {
        Trip t = store.trip();
        long now = System.currentTimeMillis();
        if (!t.running() || movedShiftAt == 0 || t.meters - shiftMeters > 300) { shiftMeters = t.meters; movedShiftAt = now; warned = false; return; }
        if (!warned && now - movedShiftAt > 2 * 60 * 60_000L) { warned = true; Notices.manager(this).notify(Notices.STILL, Notices.still(this, store)); }
    }

    private void redraw() { if (front != 0) show(store.coupleOn() || !store.get("couple.quit").isEmpty(), store.driving()); }
    private void tell() { Watcher w = watcher; if (w != null) w.changed(); }

    @Override public void onDestroy() {
        main.removeCallbacksAndMessages(null);
        try { locations.removeUpdates(this); } catch (SecurityException ignored) { /* a permissão foi tirada */ }
        if (awake.isHeld()) awake.release();
        net.shutdown();
        super.onDestroy();
    }

    // Antes do Android 11 estes três não têm versão pronta, e sem eles o app fecha ao desligar o GPS.
    @Override public void onProviderEnabled(String provider) { mode = ""; listen(); }
    @Override public void onProviderDisabled(String provider) { }
    @Override public void onStatusChanged(String provider, int status, Bundle extras) { }
    @Override public IBinder onBind(Intent intent) { return null; }
}
