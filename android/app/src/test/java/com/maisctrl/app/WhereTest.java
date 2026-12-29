package com.maisctrl.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** As mesmas regras de src/lib/where.ts e src/lib/fixedPoint.ts. */
public class WhereTest {
    private static Where at(double metersNorth, double accuracy) { return new Where(-23.5 + metersNorth / 111_195.0, -46.6, accuracy); }
    private static final long MIN = 60_000;

    @Test public void mandaQuandoAndouOuPassouTempo() {
        assertTrue(Where.shouldSend(null, 0, at(0, 20), 0));
        assertFalse(Where.shouldSend(at(0, 20), 0, at(500, 20), 5_000));
        assertTrue(Where.shouldSend(at(0, 20), 0, at(40, 20), 15_000));
        assertFalse(Where.shouldSend(at(0, 20), 0, at(10, 20), 15_000));
        assertTrue(Where.shouldSend(at(0, 20), 0, at(0, 20), 2 * MIN));
        assertTrue(Where.shouldSend(at(0, 100), 0, at(0, 30), 15_000));
    }

    @Test public void sinalRuimDepoisDeUmBomEspera() {
        assertFalse(Where.shouldSend(at(0, 20), 0, at(900, 500), 3 * MIN));
        assertTrue(Where.shouldSend(at(0, 20), 0, at(900, 500), 6 * MIN));
    }

    @Test public void oPontoArrastadoValeNoMesmoLugar() {
        double[][] fixes = { { -23.6, -46.7, -23.5, -46.6, 400 } };
        Where moved = at(50, 200).settle(fixes);
        assertEquals(-23.6, moved.lat, 1e-9);
        assertEquals(0, moved.accuracy, 0);
        assertEquals(-23.5 + 5_000 / 111_195.0, at(5_000, 20).settle(fixes).lat, 1e-9);
    }
}
