package com.maisctrl.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;

/** O que o app lembra quando está fechado: quem está ligado no mapa e a contagem do +Driver. */
final class Store {
    private final SharedPreferences prefs;

    Store(Context context) { prefs = context.getSharedPreferences("celular", Context.MODE_PRIVATE); }

    String get(String key) { return prefs.getString(key, ""); }
    void set(String key, String value) { prefs.edit().putString(key, value).apply(); }

    // Couple. O código só atualiza a posição de quem já ligou; não abre a conta da pessoa.
    boolean coupleOn() { return !get("couple.token").isEmpty(); }
    void coupleStart(String url, String key, String token, String name) {
        prefs.edit().putString("couple.url", url).putString("couple.key", key).putString("couple.token", token).putString("couple.name", name).remove("couple.quit").apply();
    }
    /** `quit`: o servidor ainda precisa apagar a posição. */
    void coupleStop(boolean quit) {
        SharedPreferences.Editor e = prefs.edit().remove("couple.token");
        if (quit) e.putString("couple.quit", get("couple.token"));
        e.apply();
    }

    double[][] fixes() {
        try {
            JSONArray list = new JSONArray(get("couple.fixes"));
            double[][] out = new double[list.length()][5];
            for (int i = 0; i < out.length; i++) for (int k = 0; k < 5; k++) out[i][k] = list.getJSONArray(i).getDouble(k);
            return out;
        } catch (JSONException none) {
            return new double[0][];
        }
    }

    // +Driver
    boolean driving() { return !get("drive.trip").isEmpty(); }
    Trip trip() { return Trip.read(get("drive.trip")); }
    void trip(Trip t) { set("drive.trip", t == null ? "" : t.write()); }

    String say(String pt, String en) { return "en".equals(get("lang")) ? en : pt; }
}
