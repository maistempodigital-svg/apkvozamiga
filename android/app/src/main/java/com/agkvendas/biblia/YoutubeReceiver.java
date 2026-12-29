package com.agkvendas.biblia;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/** Botões da notificação "esse tempo no YouTube foi com proveito?" */
public class YoutubeReceiver extends BroadcastReceiver {
    static final String ACAO = "com.agkvendas.biblia.MARCAR_YOUTUBE";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (!ACAO.equals(intent.getAction())) return;
        long id = intent.getLongExtra("id", 0);
        String tipo = intent.getStringExtra("tipo");
        if (id <= 0 || !("com".equals(tipo) || "sem".equals(tipo))) return;
        SharedPreferences p = ctx.getSharedPreferences(UsoPlugin.PREFS, Context.MODE_PRIVATE);
        BlocosYoutube.marcar(p, id, tipo);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(BlocosYoutube.NOTIF);
    }
}
