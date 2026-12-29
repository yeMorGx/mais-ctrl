package com.maisctrl.app;

import java.util.Locale;

/** Os km e o tempo de um dia de trabalho no +Driver. Só contas: não depende do Android, para dar para testar. */
final class Trip {
    /** Acima disso o ponto pode estar na rua do lado. Em metros. */
    private static final double BLURRY = 50;
    /** Mais rápido que isso é erro do GPS (uns 200 km/h). Em metros por segundo. */
    private static final double IMPOSSIBLE = 55;

    double meters;
    private long worked;
    /** Quando a contagem começou ou voltou. Zero: parada. */
    private long since;
    private boolean anchored;
    private double lat, lng;
    private long at;

    boolean running() { return since > 0; }
    boolean started() { return since > 0 || worked > 0; }

    void start(long now) {
        if (since > 0) return;
        since = Math.max(1, now);
        // O que a pessoa andou durante a pausa não entra.
        anchored = false;
    }

    void pause(long now) {
        if (since > 0) worked += Math.max(0, now - since);
        since = 0;
    }

    long elapsed(long now) { return worked + (since > 0 ? Math.max(0, now - since) : 0); }

    /** @param speed em metros por segundo, ou negativo quando o aparelho não diz. */
    void add(double newLat, double newLng, double accuracy, double speed, long now) {
        if (started() && !running()) return;
        if (accuracy > BLURRY) return;
        if (!anchored) { anchor(newLat, newLng, now); return; }
        double moved = Where.meters(lat, lng, newLat, newLng);
        // Parado, o ponto passeia em volta. Só conta depois de sair desse círculo.
        double noise = Math.max(12, accuracy) * (speed >= 0 && speed < 0.5 ? 3 : 1);
        if (moved < noise) return;
        double seconds = Math.max(0.001, (now - at) / 1000.0);
        if (moved / seconds > IMPOSSIBLE) return;
        meters += moved;
        anchor(newLat, newLng, now);
    }

    private void anchor(double newLat, double newLng, long now) { lat = newLat; lng = newLng; at = now; anchored = true; }

    String write() { return String.format(Locale.US, "%.2f;%d;%d;%b;%.7f;%.7f;%d", meters, worked, since, anchored, lat, lng, at); }

    static Trip read(String text) {
        Trip t = new Trip();
        try {
            String[] p = text.split(";");
            double meters = Double.parseDouble(p[0]);
            t.worked = Long.parseLong(p[1]); t.since = Long.parseLong(p[2]); t.anchored = Boolean.parseBoolean(p[3]);
            t.lat = Double.parseDouble(p[4]); t.lng = Double.parseDouble(p[5]); t.at = Long.parseLong(p[6]);
            t.meters = meters;
            return t;
        } catch (RuntimeException broken) {
            return new Trip();
        }
    }
}
