package com.agkvendas.biblia;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Depois de reiniciar o celular, religa a checagem do tempo (se estiver ativa). */
public class BootTempoReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) { AlertaTempoReceiver.agendar(ctx); LembreteReceiver.agendar(ctx); }
    }
}
