package com.maisctrl.app;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.os.Build;

import androidx.core.content.ContextCompat;
import androidx.core.content.pm.PackageInfoCompat;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Procura a versão nova no site, baixa e entrega ao Android para instalar. O endereço é fixo e o Android só aceita um APK com a mesma chave. */
final class Updater {
    private static final String SITE = "https://mais-ctrl.vercel.app/downloads/", DONE = "com.maisctrl.app.INSTALACAO";

    interface Progress { void at(int percent); }
    interface End { void failed(String why); }

    private Updater() {}

    static long current(Context c) {
        try { return PackageInfoCompat.getLongVersionCode(c.getPackageManager().getPackageInfo(c.getPackageName(), 0)); }
        catch (android.content.pm.PackageManager.NameNotFoundException never) { return 0; }
    }

    private static HttpURLConnection open(String file) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(SITE + file).openConnection();
        c.setConnectTimeout(15_000); c.setReadTimeout(30_000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException("http " + c.getResponseCode()); }
        return c;
    }

    static JSONObject latest() throws Exception {
        HttpURLConnection c = open("versao.json?t=" + System.currentTimeMillis());
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] part = new byte[1024];
            for (int n; (n = in.read(part)) > 0 && all.size() < 20_000; ) all.write(part, 0, n);
            return new JSONObject(all.toString("UTF-8"));
        } finally { c.disconnect(); }
    }

    static File download(Context app, JSONObject version, Progress progress) throws Exception {
        long code = version.getLong("code"), size = version.getLong("size");
        File file = new File(app.getCacheDir(), "maisctrl-novo.apk");
        MessageDigest sum = MessageDigest.getInstance("SHA-256");
        HttpURLConnection c = open("maisctrl.apk?v=" + code);
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(file)) {
            byte[] part = new byte[64 * 1024];
            long done = 0; int shown = -1;
            for (int n; (n = in.read(part)) > 0; ) {
                out.write(part, 0, n); sum.update(part, 0, n); done += n;
                int percent = (int) Math.min(100, done * 100 / Math.max(1, size));
                if (percent != shown) { shown = percent; progress.at(percent); }
            }
        } finally { c.disconnect(); }
        StringBuilder hex = new StringBuilder();
        for (byte b : sum.digest()) hex.append(String.format("%02x", b));
        if (!hex.toString().equalsIgnoreCase(version.getString("sha256"))) { file.delete(); throw new IOException("arquivo incompleto"); }
        return file;
    }

    static void install(Context app, File apk, End end) throws IOException {
        PackageInstaller installer = app.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(app.getPackageName());
        // Depois da primeira atualização feita por aqui, o Android 12 em diante pode dispensar a pergunta.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(p);
        try (PackageInstaller.Session session = installer.openSession(id)) {
            try (InputStream in = new FileInputStream(apk); OutputStream out = session.openWrite("maisctrl", 0, apk.length())) {
                byte[] part = new byte[64 * 1024];
                for (int n; (n = in.read(part)) > 0; ) out.write(part, 0, n);
                session.fsync(out);
            }
            ContextCompat.registerReceiver(app, new BroadcastReceiver() {
                @Override public void onReceive(Context c, Intent got) {
                    int status = got.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
                    if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                        @SuppressWarnings("deprecation") Intent confirm = got.getParcelableExtra(Intent.EXTRA_INTENT);
                        if (confirm != null) app.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                        return;
                    }
                    app.unregisterReceiver(this);
                    apk.delete();
                    if (status != PackageInstaller.STATUS_SUCCESS) { new Store(app).set("updating", ""); end.failed(status == PackageInstaller.STATUS_FAILURE_ABORTED ? "cancelada" : "falhou"); }
                }
            }, new IntentFilter(DONE), ContextCompat.RECEIVER_NOT_EXPORTED);
            new Store(app).set("updating", "1");
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0);
            session.commit(PendingIntent.getBroadcast(app, id, new Intent(DONE).setPackage(app.getPackageName()), flags).getIntentSender());
        }
    }
}
