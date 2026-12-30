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
import android.animation.ValueAnimator;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.graphics.RectF;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.graphics.Outline;
import android.view.ViewOutlineProvider;
import android.widget.LinearLayout;
import android.widget.ScrollView;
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
    static String hojeKey() {
        Calendar h = Calendar.getInstance();
        return h.get(Calendar.YEAR) + "-" + (h.get(Calendar.MONTH) + 1) + "-" + h.get(Calendar.DAY_OF_MONTH);
    }

    /** Versos já respondidos hoje (o aviso não mostra de novo os que já foram respondidos). */
    static java.util.HashSet<String> feitosHoje(Context c) {
        java.util.HashSet<String> set = new java.util.HashSet<>();
        SharedPreferences p = prefs(c);
        try {
            JSONObject f = new JSONObject(p.getString("feitos", "{}"));
            if (hojeKey().equals(f.optString("data"))) {
                JSONArray ks = f.optJSONArray("ks");
                if (ks != null) for (int i = 0; i < ks.length(); i++) set.add(ks.getString(i));
            }
        } catch (Exception ignored) { }
        return set;
    }

    static void marcarFeito(Context c, String chave) {
        SharedPreferences p = prefs(c);
        java.util.HashSet<String> set = feitosHoje(c);
        set.add(chave);
        JSONArray ks = new JSONArray();
        for (String k : set) ks.put(k);
        try {
            p.edit().putString("feitos", new JSONObject().put("data", hojeKey()).put("ks", ks).toString()).apply();
        } catch (Exception ignored) { }
    }

    /** Mostra os versos de hoje ainda não respondidos, um embaixo do outro: a imagem do cartão com os botões por cima. */
    static void mostrar(final Context c) {
        if (!podeSobrepor(c)) return;
        // Shabat (sexta 15h até sábado à noite): o aviso não aparece
        Calendar agora = Calendar.getInstance();
        int dia = agora.get(Calendar.DAY_OF_WEEK), hora = agora.get(Calendar.HOUR_OF_DAY);
        if ((dia == Calendar.FRIDAY && hora >= 15) || (dia == Calendar.SATURDAY && hora < 20)) return;
        SharedPreferences p = prefs(c);
        final JSONArray todos;
        try { todos = new JSONArray(p.getString("pendentes", "[]")); } catch (Exception e) { return; }
        final java.util.HashSet<String> feitos = feitosHoje(c);
        final WindowManager wm = (WindowManager) c.getSystemService(Context.WINDOW_SERVICE);
        final View[] v = new View[1];
        final LinearLayout coluna = new LinearLayout(c);
        coluna.setOrientation(LinearLayout.VERTICAL);
        final int[] restantes = {0};
        final int[] fundo = {0, 0}; // cores do cenário do primeiro verso: viram o fundo inteiro da tela
        try {
            int ordem = 0;
            for (int i = 0; i < todos.length(); i++) {
                JSONObject item = todos.getJSONObject(i);
                final String chave = item.getString("k");
                if (feitos.contains(chave)) continue;
                if (fundo[0] == 0) { fundo[0] = Color.parseColor(item.optString("c1", "#3b2a18")); fundo[1] = Color.parseColor(item.optString("c2", "#1a1208")); }
                final FrameLayout cartao = new FrameLayout(c);
                final float raio = dp(c, 18);
                cartao.setOutlineProvider(new ViewOutlineProvider() {
                    @Override public void getOutline(View view, Outline outline) { outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), raio); }
                });
                cartao.setClipToOutline(true);

                String img = item.optString("img", "");
                Bitmap bmp = null;
                if (img.length() > 0) {
                    try { byte[] bytes = Base64.decode(img, Base64.DEFAULT); bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length); } catch (Exception ignored) { }
                }
                if (bmp != null) {
                    ImageView iv = new ImageView(c);
                    iv.setImageBitmap(bmp);
                    iv.setAdjustViewBounds(true);
                    iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
                    cartao.addView(iv, new FrameLayout.LayoutParams(-1, -2));
                } else {
                    // sem imagem: texto numa caixa clara, com o mesmo cenário de cor
                    int topo = Color.parseColor(item.optString("c1", "#3b2a18"));
                    int base = Color.parseColor(item.optString("c2", "#1a1208"));
                    LinearLayout fundoTxt = new LinearLayout(c);
                    fundoTxt.setOrientation(LinearLayout.VERTICAL);
                    fundoTxt.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { topo, base }));
                    int pad = dp(c, 18);
                    fundoTxt.setPadding(pad, pad, pad, dp(c, 80));
                    TextView corpo = texto(c, "“" + item.getString("t") + "”", 18, "#2b2118", false);
                    corpo.setTypeface(Typeface.SERIF);
                    corpo.setBackgroundColor(Color.parseColor("#f5ecdc"));
                    corpo.setPadding(dp(c, 14), dp(c, 14), dp(c, 14), dp(c, 14));
                    fundoTxt.addView(corpo, new LinearLayout.LayoutParams(-1, -2));
                    cartao.addView(fundoTxt, new FrameLayout.LayoutParams(-1, -2));
                }

                final View[] refCartao = {cartao};
                LinearLayout linha = new LinearLayout(c);
                linha.setOrientation(LinearLayout.HORIZONTAL);
                Button sei = botaoPequeno(c, "✅ Sei de cor", "#8a5a1e", "#ffffff", () -> responder(c, wm, v, coluna, refCartao[0], restantes, chave, "sei"));
                Button ainda = botaoPequeno(c, "🔁 Ainda não", "#fff8ea", "#8a5a1e", () -> responder(c, wm, v, coluna, refCartao[0], restantes, chave, "ainda"));
                Button ja = botaoPequeno(c, "🏁 Já decorei", "#fff8ea", "#8a5a1e", () -> responder(c, wm, v, coluna, refCartao[0], restantes, chave, "ja"));
                linha.addView(sei, pequenoLp(c, 0, 0));
                linha.addView(ainda, pequenoLp(c, 6, 6));
                linha.addView(ja, pequenoLp(c, 6, 0));
                FrameLayout.LayoutParams llp = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM);
                llp.leftMargin = dp(c, 14); llp.rightMargin = dp(c, 14); llp.bottomMargin = dp(c, 14);
                cartao.addView(linha, llp);

                // entrada com movimento: cada verso aparece um pouco depois do anterior
                cartao.setAlpha(0f); cartao.setScaleX(0.94f); cartao.setScaleY(0.94f);
                cartao.animate().alpha(1f).scaleX(1f).scaleY(1f).setStartDelay(ordem * 140L).setDuration(420).start();
                ordem++;

                LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(-1, -2);
                clp.bottomMargin = dp(c, 14);
                coluna.addView(cartao, clp);
                restantes[0]++;
            }
        } catch (Exception e) { return; }
        if (restantes[0] == 0) return;

        LinearLayout raiz = new LinearLayout(c);
        raiz.setOrientation(LinearLayout.VERTICAL);
        // fundo opaco com o cenário: a tela do celular não aparece atrás dos versos
        raiz.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
            new int[] { fundo[0] != 0 ? fundo[0] : Color.parseColor("#3b2a18"), fundo[1] != 0 ? fundo[1] : Color.parseColor("#1a1208") }));
        int pad = dp(c, 12);
        raiz.setPadding(pad, dp(c, 36), pad, pad);
        ScrollView rolagem = new ScrollView(c);
        rolagem.addView(coluna);
        raiz.addView(rolagem, new LinearLayout.LayoutParams(-1, 0, 1f));
        Button fechar = botaoPequeno(c, "✕ Fechar", "#b3000000", "#ffffff", () -> fechar(wm, v));
        LinearLayout.LayoutParams flp = new LinearLayout.LayoutParams(-2, dp(c, 40));
        flp.topMargin = dp(c, 8);
        raiz.addView(fechar, flp);

        WindowManager.LayoutParams wp = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            android.graphics.PixelFormat.TRANSLUCENT);
        wp.gravity = Gravity.TOP;
        v[0] = raiz;
        raiz.setAlpha(0f);
        try {
            wm.addView(raiz, wp);
            raiz.animate().alpha(1f).setDuration(260).start();
        } catch (Exception ignored) { v[0] = null; }
    }

    static LinearLayout.LayoutParams pequenoLp(Context c, int esq, int dir) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(c, 40), 1f);
        lp.leftMargin = dp(c, esq); lp.rightMargin = dp(c, dir);
        return lp;
    }

    static Button botaoPequeno(Context c, String rotulo, String fundo, String cor, Runnable acao) {
        Button b = new Button(c);
        b.setText(rotulo); b.setTextColor(Color.parseColor(cor)); b.setAllCaps(false); b.setTextSize(12);
        b.setPadding(dp(c, 4), 0, dp(c, 4), 0);
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.parseColor(fundo)); g.setCornerRadius(dp(c, 20)); g.setStroke(dp(c, 2), Color.parseColor("#8a5a1e"));
        b.setBackground(g);
        b.setOnClickListener((View x) -> acao.run());
        return b;
    }

    /** Guarda a resposta de um verso, tira o cartão dele e fecha quando não sobrar nenhum. */
    static void responder(Context c, WindowManager wm, View[] v, LinearLayout coluna, View cartao, int[] restantes, String chave, String acao) {
        SharedPreferences p = prefs(c);
        try {
            JSONArray fila = new JSONArray(p.getString("respostas", "[]"));
            fila.put(new JSONObject().put("k", chave).put("acao", acao));
            p.edit().putString("respostas", fila.toString()).apply();
        } catch (Exception ignored) { }
        marcarFeito(c, chave);
        coluna.removeView(cartao);
        restantes[0]--;
        if (restantes[0] <= 0) fechar(wm, v);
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
