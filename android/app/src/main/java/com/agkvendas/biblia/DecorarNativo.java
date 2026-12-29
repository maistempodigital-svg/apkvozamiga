package com.agkvendas.biblia;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** Aviso "Decorar versos": tela cheia por cima de outros apps, sem som, com botões. */
public final class DecorarNativo {
    static final String PREFS = "decorar_nativo";
    static final String ACAO_ALARME = "com.agkvendas.biblia.DECORAR_ALARME";
    static final int CODIGO_BASE = 4100;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static boolean podeSobrepor(Context c) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(c);
    }

    /** Agenda um alarme diário por horário (HH:mm). Cancela os antigos antes. */
    static void reagendar(Context c) {
        SharedPreferences p = prefs(c);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        for (int i = 0; i < 12; i++) {
            Intent it = new Intent(c, DecorarReceiver.class).setAction(ACAO_ALARME).putExtra("i", i);
            PendingIntent pi = PendingIntent.getBroadcast(c, CODIGO_BASE + i, it, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (pi != null && am != null) { am.cancel(pi); pi.cancel(); }
        }
        if (!p.getBoolean("sobre", false)) return;
        try {
            JSONArray horas = new JSONArray(p.getString("horas", "[]"));
            for (int i = 0; i < horas.length(); i++) {
                String[] hm = horas.getString(i).split(":");
                Calendar cal = Calendar.getInstance();
                cal.set(Calendar.HOUR_OF_DAY, Integer.parseInt(hm[0]));
                cal.set(Calendar.MINUTE, Integer.parseInt(hm[1]));
                cal.set(Calendar.SECOND, 0);
                if (cal.getTimeInMillis() <= System.currentTimeMillis()) cal.add(Calendar.DAY_OF_MONTH, 1);
                Intent it = new Intent(c, DecorarReceiver.class).setAction(ACAO_ALARME).putExtra("i", i);
                PendingIntent pi = PendingIntent.getBroadcast(c, CODIGO_BASE + i, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                if (am != null) am.setRepeating(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), AlarmManager.INTERVAL_DAY, pi);
            }
        } catch (Exception ignored) { }
    }

    /** Mostra o próximo verso pendente por cima de tudo (se a permissão estiver ligada). */
    static void mostrar(final Context c) {
        if (!podeSobrepor(c)) return;
        // Shabat (sexta 15h até sábado à noite): o aviso não aparece
        Calendar agora = Calendar.getInstance();
        int dia = agora.get(Calendar.DAY_OF_WEEK), hora = agora.get(Calendar.HOUR_OF_DAY);
        if ((dia == Calendar.FRIDAY && hora >= 15) || (dia == Calendar.SATURDAY && hora < 20)) return;
        SharedPreferences p = prefs(c);
        final JSONArray itens;
        try { itens = new JSONArray(p.getString("pendentes", "[]")); } catch (Exception e) { return; }
        int pos = p.getInt("pos", 0);
        if (pos >= itens.length()) { p.edit().putInt("pos", 0).apply(); return; }
        final WindowManager wm = (WindowManager) c.getSystemService(Context.WINDOW_SERVICE);
        final View[] v = new View[1];
        try {
            JSONObject item = itens.getJSONObject(pos);
            final String chave = item.getString("k");
            boolean claro = !"escuro".equals(item.optString("fg", "claro"));
            String corTexto = claro ? "#fff8ea" : "#2b2118";
            String corDestaque = claro ? "#ffe7a8" : "#8a5a1e";
            LinearLayout raiz = new LinearLayout(c);
            raiz.setOrientation(LinearLayout.VERTICAL);
            raiz.setGravity(Gravity.CENTER);
            int topo = Color.parseColor(item.optString("c1", "#3b2a18"));
            int base = Color.parseColor(item.optString("c2", "#1a1208"));
            raiz.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { topo, base }));
            int pad = dp(c, 24);
            raiz.setPadding(pad, dp(c, 56), pad, pad);

            TextView titulo = texto(c, "🧠 Decorar este verso", 15, corDestaque, true);
            titulo.setGravity(Gravity.CENTER);
            raiz.addView(titulo);

            TextView corpo = texto(c, "“" + item.getString("t") + "”", 20, corTexto, false);
            corpo.setGravity(Gravity.CENTER);
            corpo.setTypeface(Typeface.SERIF);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
            lp.topMargin = dp(c, 24); lp.bottomMargin = dp(c, 16);
            raiz.addView(corpo, lp);

            TextView ref = texto(c, item.getString("nome"), 16, corDestaque, true);
            ref.setGravity(Gravity.CENTER);
            raiz.addView(ref);

            LinearLayout botoes = new LinearLayout(c);
            botoes.setOrientation(LinearLayout.VERTICAL);
            LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(-1, -2);
            blp.topMargin = dp(c, 32);
            raiz.addView(botoes, blp);

            botoes.addView(botao(c, "✅ Sei de cor", "#8a5a1e", "#ffffff", () -> responder(c, wm, v, itens, chave, "sei")));
            botoes.addView(botao(c, "🔁 Ainda não", "#ffffff", "#8a5a1e", () -> responder(c, wm, v, itens, chave, "ainda")));
            botoes.addView(botao(c, "Fechar", "#ffffff", "#5a4a3a", () -> fechar(wm, v)));

            WindowManager.LayoutParams wp = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                android.graphics.PixelFormat.TRANSLUCENT);
            wp.gravity = Gravity.CENTER;
            v[0] = raiz;
            raiz.setAlpha(0f);
            wm.addView(raiz, wp);
            raiz.animate().alpha(1f).setDuration(260).start();
        } catch (Exception ignored) { }
    }

    /** Guarda a resposta para o app aplicar quando for aberto, e mostra o próximo verso. */
    static void responder(Context c, WindowManager wm, View[] v, JSONArray itens, String chave, String acao) {
        SharedPreferences p = prefs(c);
        try {
            JSONArray fila = new JSONArray(p.getString("respostas", "[]"));
            fila.put(new JSONObject().put("k", chave).put("acao", acao));
            p.edit().putString("respostas", fila.toString()).putInt("pos", p.getInt("pos", 0) + 1).apply();
        } catch (Exception ignored) { }
        fechar(wm, v);
        mostrar(c);
    }

    static void fechar(WindowManager wm, View[] v) {
        try { if (v[0] != null && wm != null) wm.removeView(v[0]); } catch (Exception ignored) { }
        v[0] = null;
    }

    static int dp(Context c, int d) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, d, c.getResources().getDisplayMetrics())); }

    static TextView texto(Context c, String t, int sp, String cor, boolean negrito) {
        TextView tv = new TextView(c);
        tv.setText(t); tv.setTextSize(sp); tv.setTextColor(Color.parseColor(cor));
        if (negrito) tv.setTypeface(Typeface.DEFAULT_BOLD);
        return tv;
    }

    static Button botao(Context c, String rotulo, String fundo, String cor, Runnable acao) {
        Button b = new Button(c);
        b.setText(rotulo); b.setTextColor(Color.parseColor(cor)); b.setAllCaps(false); b.setTextSize(17);
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.parseColor(fundo)); g.setCornerRadius(dp(c, 14)); g.setStroke(dp(c, 2), Color.parseColor("#8a5a1e"));
        b.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(c, 56));
        lp.bottomMargin = dp(c, 12);
        b.setLayoutParams(lp);
        b.setOnClickListener((View x) -> acao.run());
        return b;
    }
}
