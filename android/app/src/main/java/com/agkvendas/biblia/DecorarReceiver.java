package com.agkvendas.biblia;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Dispara o aviso nos horários marcados e reagenda depois de reiniciar o celular. */
public class DecorarReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent it) {
        String a = it == null ? "" : String.valueOf(it.getAction());
        if (DecorarNativo.ACAO_ALARME.equals(a)) {
            DecorarNativo.mostrar(c);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            DecorarNativo.reagendar(c);
        }
    }
}
