package com.maisctrl.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class TripTest {
    /** Um grau de latitude tem uns 111 km. */
    private static double north(double meters) { return -23.5 + meters / 111_195.0; }

    @Test public void somaOsKmDeQuemAnda() {
        Trip t = new Trip();
        for (int i = 0; i <= 100; i++) t.add(north(i * 50), -46.6, 8, 15, i * 3_000L);
        assertEquals(5_000, t.meters, 15);
    }

    @Test public void paradoNaoGanhaKm() {
        Trip t = new Trip();
        for (int i = 0; i <= 200; i++) t.add(north(i % 2 == 0 ? 0 : 9), -46.6, 10, 0, i * 3_000L);
        assertEquals(0, t.meters, 0.01);
    }

    @Test public void sinalRuimESaltoImpossivelFicamDeFora() {
        Trip t = new Trip();
        t.add(north(0), -46.6, 8, 10, 0);
        t.add(north(400), -46.6, 300, 10, 3_000);
        t.add(north(5_000), -46.6, 8, 10, 6_000);
        t.add(north(60), -46.6, 8, 10, 9_000);
        assertEquals(60, t.meters, 1);
    }

    @Test public void oTrechoDaPausaNaoConta() {
        Trip t = new Trip();
        t.start(1);
        t.add(north(0), -46.6, 8, 10, 0);
        t.add(north(100), -46.6, 8, 10, 10_000);
        t.pause(60_001);
        t.add(north(3_000), -46.6, 8, 10, 70_000);
        assertEquals(60_000, t.elapsed(500_000));
        t.start(600_000);
        t.add(north(9_000), -46.6, 8, 10, 600_000);
        t.add(north(9_100), -46.6, 8, 10, 610_000);
        assertEquals(200, t.meters, 1);
        assertEquals(120_000, t.elapsed(660_000));
    }

    @Test public void sobreviveAoCelularFecharOApp() {
        Trip t = new Trip();
        t.start(1_000);
        t.add(north(0), -46.6, 8, 10, 1_000);
        t.add(north(100), -46.6, 8, 10, 9_000);
        Trip back = Trip.read(t.write());
        back.add(north(200), -46.6, 8, 10, 20_000);
        assertEquals(200, back.meters, 1);
        assertEquals(30_000, back.elapsed(31_000));
        assertTrue(Trip.read("lixo").meters == 0);
    }
}
