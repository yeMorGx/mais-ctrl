package com.maisctrl.app;

import android.content.Intent;
import android.net.Uri;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** Texto compartilhado de outro app vira um endereço, que o site recebe pelo evento appUrlOpen (NativeBridge). */
    @Override
    protected void onNewIntent(Intent intent) {
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            // Reabrir pelos apps recentes não repete o que já foi compartilhado.
            boolean again = (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
            intent.setAction(Intent.ACTION_MAIN);
            if (text != null && !again) {
                Uri.Builder url = new Uri.Builder().scheme("com.maisctrl.app").authority("compartilhar").appendQueryParameter("text", text.toString());
                if (subject != null) url.appendQueryParameter("title", subject);
                super.onNewIntent(new Intent(Intent.ACTION_VIEW, url.build()));
                return;
            }
        }
        super.onNewIntent(intent);
    }
}
