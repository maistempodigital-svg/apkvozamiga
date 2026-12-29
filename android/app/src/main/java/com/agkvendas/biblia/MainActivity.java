package com.agkvendas.biblia;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(UsoPlugin.class);
        registerPlugin(OuvidoPlugin.class);
        registerPlugin(LembretePlugin.class);
        registerPlugin(DecorarPlugin.class);
        registerPlugin(PapelPlugin.class);
        super.onCreate(savedInstanceState);
        guardarDestino(getIntent());
        apagarRestosDaIa();
    }

    /** A IA foi retirada do app: apaga a chave antiga que tenha ficado guardada no celular. */
    private void apagarRestosDaIa() {
        try {
            if (android.os.Build.VERSION.SDK_INT >= 24) deleteSharedPreferences("ia_chaves");
            else getSharedPreferences("ia_chaves", MODE_PRIVATE).edit().clear().apply();
        } catch (Exception ignored) { }
        try {
            java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
            if (ks.containsAlias("biblia_ia_chave")) ks.deleteEntry("biblia_ia_chave");
        } catch (Exception ignored) { }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        guardarDestino(intent);
    }

    /** Notificação tocada: guarda para qual tela o app deve ir (o app pergunta ao abrir/voltar). */
    private void guardarDestino(Intent intent) {
        if (intent == null) return;
        String d = intent.getStringExtra("destino");
        if (d != null && d.matches("[a-z]{2,12}(:[0-9.]{1,14})?")) {
            getSharedPreferences(UsoPlugin.PREFS, MODE_PRIVATE).edit().putString("destino", d).apply();
            intent.removeExtra("destino");
        }
    }
}
