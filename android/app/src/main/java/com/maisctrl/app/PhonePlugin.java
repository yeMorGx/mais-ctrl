package com.maisctrl.app;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONObject;

import java.io.File;
import java.util.concurrent.atomic.AtomicBoolean;

/** O que o site pede ao celular. No site: src/lib/deviceApp.ts. */
@CapacitorPlugin(name = "Celular", permissions = {
    @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
    @Permission(alias = "background", strings = { Manifest.permission.ACCESS_BACKGROUND_LOCATION }),
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }),
})
public class PhonePlugin extends Plugin {
    static volatile Runnable tokenChanged;
    private final AtomicBoolean updating = new AtomicBoolean();
    private Store store;

    @Override public void load() {
        store = new Store(getContext());
        Notices.channels(getContext());
        LocationService.watcher = () -> notifyListeners("changed", state());
        tokenChanged = () -> notifyListeners("token", new JSObject());
        LocationService.refresh(getContext());
    }

    @Override protected void handleOnDestroy() { LocationService.watcher = null; tokenChanged = null; }

    private boolean background() { return LocationService.background(getContext()); }
    private boolean batteryFree() { return ((PowerManager) getContext().getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(getContext().getPackageName()); }

    private JSObject state() {
        JSObject o = new JSObject();
        o.put("version", Updater.current(getContext()));
        o.put("location", LocationService.allowed(getContext()));
        o.put("precise", ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED);
        o.put("gps", ((LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE)).isProviderEnabled(LocationManager.GPS_PROVIDER));
        o.put("background", background());
        o.put("notifications", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        o.put("battery", batteryFree());
        o.put("couple", store.coupleOn());
        if (store.driving()) {
            Trip t = store.trip();
            JSObject d = new JSObject();
            d.put("km", Math.round(t.meters / 100) / 10.0);
            d.put("ms", t.elapsed(System.currentTimeMillis()));
            d.put("running", t.running());
            o.put("drive", d);
        }
        return o;
    }

    @PluginMethod public void status(PluginCall call) { call.resolve(state()); }

    /** Pede uma permissão por vez. Responde com o estado de agora, tendo a pessoa permitido ou não. */
    @PluginMethod public void ask(PluginCall call) {
        String what = call.getString("what", "");
        switch (what) {
            case "location":
                if (getPermissionState("location") == PermissionState.GRANTED) call.resolve(state()); else requestPermissionForAlias("location", call, "answered");
                break;
            case "background":
                if (background() || !LocationService.allowed(getContext())) call.resolve(state()); else requestPermissionForAlias("background", call, "answered");
                break;
            case "notifications":
                if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) call.resolve(state()); else requestPermissionForAlias("notifications", call, "answered");
                break;
            case "battery":
                if (!batteryFree()) launch(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app()));
                call.resolve(state());
                break;
            default: call.reject("permissão desconhecida");
        }
    }
    @PermissionCallback private void answered(PluginCall call) { call.resolve(state()); }

    private Uri app() { return Uri.parse("package:" + getContext().getPackageName()); }
    private void launch(Intent i) { try { getActivity().startActivity(i); } catch (ActivityNotFoundException none) { getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app())); } }

    /** Quem negou de vez só muda pelos ajustes do celular. */
    @PluginMethod public void settings(PluginCall call) { launch(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app())); call.resolve(); }

    @PluginMethod public void language(PluginCall call) { store.set("lang", call.getString("lang", "pt")); call.resolve(); }

    @PluginMethod public void startCouple(PluginCall call) {
        String url = call.getString("url"), key = call.getString("key"), token = call.getString("token");
        if (url == null || !url.startsWith("https://") || key == null || token == null || token.isEmpty()) { call.reject("faltam dados"); return; }
        store.coupleStart(url, key, token, call.getString("name", ""));
        boolean on = LocationService.refresh(getContext());
        if (!on) store.coupleStop(false);
        JSObject o = state(); o.put("started", on);
        call.resolve(o);
    }
    /** O site já apagou a posição no servidor; aqui só para de mandar. */
    @PluginMethod public void stopCouple(PluginCall call) { store.coupleStop(false); LocationService.refresh(getContext()); call.resolve(state()); }
    @PluginMethod public void fixes(PluginCall call) { store.set("couple.fixes", call.getArray("list").toString()); call.resolve(); }

    @PluginMethod public void startDrive(PluginCall call) {
        store.set("drive.cost", String.valueOf(call.getDouble("cost", 0.0)));
        store.set("drive.fuel", call.getString("fuel", ""));
        Trip t = store.trip();
        t.start(System.currentTimeMillis());
        store.trip(t);
        boolean on = LocationService.refresh(getContext());
        if (!on) store.trip(null);
        JSObject o = state(); o.put("started", on);
        call.resolve(o);
    }
    @PluginMethod public void pauseDrive(PluginCall call) {
        if (store.driving()) { Trip t = store.trip(); t.pause(System.currentTimeMillis()); store.trip(t); LocationService.refresh(getContext()); }
        call.resolve(state());
    }
    /** O dia foi salvo ou descartado: zera a contagem. */
    @PluginMethod public void clearDrive(PluginCall call) { store.trip(null); LocationService.refresh(getContext()); call.resolve(state()); }

    @PluginMethod public void pushToken(PluginCall call) {
        // Sem o arquivo do Firebase no APK, pedir o token fecharia o app.
        int id = getContext().getResources().getIdentifier("google_app_id", "string", getContext().getPackageName());
        if (id == 0) { call.resolve(new JSObject().put("token", JSONObject.NULL)); return; }
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener((task) -> call.resolve(new JSObject().put("token", task.isSuccessful() ? task.getResult() : JSONObject.NULL)));
    }

    @PluginMethod public void latest(PluginCall call) {
        new Thread(() -> {
            try {
                JSONObject v = Updater.latest();
                JSObject o = new JSObject();
                o.put("code", v.getLong("code")); o.put("name", v.optString("name")); o.put("size", v.optLong("size")); o.put("current", Updater.current(getContext()));
                call.resolve(o);
            } catch (Exception e) { call.reject("sem versão"); }
        }).start();
    }

    /** `needs`: a pessoa precisa permitir que o MaisCtrl instale o próprio APK. A tela de ajuste já foi aberta. */
    @PluginMethod public void update(PluginCall call) {
        Context app = getContext().getApplicationContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !app.getPackageManager().canRequestPackageInstalls()) {
            launch(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, app()));
            call.resolve(new JSObject().put("needs", true));
            return;
        }
        if (!updating.compareAndSet(false, true)) { call.resolve(new JSObject().put("needs", false)); return; }
        call.resolve(new JSObject().put("needs", false));
        new Thread(() -> {
            try {
                JSONObject v = Updater.latest();
                if (v.getLong("code") <= Updater.current(app)) throw new IllegalStateException("já é a última");
                File apk = Updater.download(app, v, (percent) -> notifyListeners("update", new JSObject().put("percent", percent)));
                Updater.install(app, apk, (why) -> notifyListeners("update", new JSObject().put("failed", why)));
            } catch (Exception e) {
                notifyListeners("update", new JSObject().put("failed", "falhou"));
            } finally { updating.set(false); }
        }).start();
    }
}
