package com.maisctrl.app;

/** Uma posição, e quando vale a pena mandar. As regras são as mesmas do site (src/lib/where.ts e src/lib/fixedPoint.ts). */
final class Where {
    final double lat, lng, accuracy;

    Where(double lat, double lng, double accuracy) { this.lat = lat; this.lng = lng; this.accuracy = accuracy; }

    static double meters(double aLat, double aLng, double bLat, double bLng) {
        double dLat = Math.toRadians(bLat - aLat), dLng = Math.toRadians(bLng - aLng);
        double h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(Math.toRadians(aLat)) * Math.cos(Math.toRadians(bLat)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
    }

    double to(Where other) { return meters(lat, lng, other.lat, other.lng); }

    /** Manda quando a pessoa andou, quando o sinal melhorou bastante ou de tempos em tempos. */
    static boolean shouldSend(Where last, long lastAt, Where next, long now) {
        if (last == null) return true;
        long age = now - lastAt;
        if (age < 10_000) return false;
        if (next.accuracy > 200 && next.accuracy > last.accuracy * 3 && age < 5 * 60_000) return false;
        return age >= 2 * 60_000 || last.to(next) > Math.max(30, next.accuracy / 2) || next.accuracy < last.accuracy / 2;
    }

    /** O acerto que a pessoa fez no mapa. Cada linha: ponto certo (lat, lng) e o que o aparelho dizia (lat, lng, precisão). */
    Where settle(double[][] fixes) {
        for (double[] f : fixes) {
            Where point = new Where(f[0], f[1], 0), from = new Where(f[2], f[3], f[4]);
            boolean covers = accuracy <= 50 && from.accuracy > 150
                ? point.to(this) <= 200
                : from.to(this) <= Math.min(1000, Math.max(150, accuracy + from.accuracy));
            if (covers) return point;
        }
        return this;
    }
}
