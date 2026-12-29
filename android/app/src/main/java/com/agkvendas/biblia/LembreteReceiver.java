package com.agkvendas.biblia;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Build;
import android.service.notification.StatusBarNotification;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Lembretes de leitura "fortes": notificação que salta na tela, grande com imagem do progresso,
 * botões (Ler agora / Verso do dia / Daqui 30 min / Já li), número na bolinha do ícone e insistência.
 * O app guarda o estado do plano (LembretePlugin.salvar); aqui só se lê esse estado.
 */
public class LembreteReceiver extends BroadcastReceiver {
    static final String CANAL = "lembrete_forte";
    static final String PREFS = "lembrete_forte";
    static final int NOTIF = 7800;
    static final String DISPARAR = "com.agkvendas.biblia.LEMBRETE", ADIAR = "com.agkvendas.biblia.LEMBRETE_ADIAR",
        LIDO = "com.agkvendas.biblia.LEMBRETE_LIDO", APAGADA = "com.agkvendas.biblia.LEMBRETE_APAGADA", NOITE = "com.agkvendas.biblia.LEMBRETE_NOITE";

    static String hoje() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    static void criarCanal(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || Build.VERSION.SDK_INT < 26 || nm.getNotificationChannel(CANAL) != null) return;
        NotificationChannel c = new NotificationChannel(CANAL, "Lembrete de leitura (destaque)", NotificationManager.IMPORTANCE_HIGH);
        c.setDescription("Aparece no alto da tela, com o progresso do plano e botões para ler");
        c.setShowBadge(true);
        c.enableVibration(true);
        nm.createNotificationChannel(c);
    }

    /** Agenda o próximo horário de cada lembrete (e a checagem da noite). */
    static void agendar(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        JSONArray horas;
        try { horas = new JSONArray(p.getString("horas", "[]")); } catch (Exception e) { horas = new JSONArray(); }
        boolean ativo = p.getBoolean("ativo", false);
        for (int i = 0; i < 4; i++) {
            PendingIntent pi = pendente(ctx, DISPARAR, 7810 + i, i);
            am.cancel(pi);
            if (!ativo || i >= horas.length()) continue;
            String[] hm = horas.optString(i, "").split(":");
            if (hm.length != 2) continue;
            marcarAlarme(ctx, am, proximo(Integer.parseInt(hm[0]), Integer.parseInt(hm[1])), pi);
        }
        PendingIntent noite = pendente(ctx, NOITE, 7820, 0);
        am.cancel(noite);
        if (ativo) marcarAlarme(ctx, am, proximo(21, 30), noite);
    }

    static long proximo(int h, int m) {
        Calendar c = Calendar.getInstance(); c.set(Calendar.HOUR_OF_DAY, h); c.set(Calendar.MINUTE, m); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= System.currentTimeMillis() + 30000) c.add(Calendar.DAY_OF_MONTH, 1);
        return c.getTimeInMillis();
    }

    static void marcarAlarme(Context ctx, AlarmManager am, long quando, PendingIntent pi) {
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando, pi);
            else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando, pi);
        } catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando, pi); }
    }

    static PendingIntent pendente(Context ctx, String acao, int cod, int i) {
        Intent it = new Intent(ctx, LembreteReceiver.class).setAction(acao).putExtra("i", i);
        return PendingIntent.getBroadcast(ctx, cod, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent abrirApp(Context ctx, int cod, String destino) {
        Intent it = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("destino", destino);
        return PendingIntent.getActivity(ctx, cod, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static JSONObject estado(Context ctx) {
        try { return new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("estado", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    /** Quantos capítulos faltam hoje: o que faltava quando o app foi aberto + a meta de cada dia que passou sem abrir. */
    static int faltaHoje(JSONObject s) {
        int resta = s.optInt("resta", 0), porDia = Math.max(1, s.optInt("porDia", 1)), faltam = s.optInt("faltamTotal", 9999);
        String data = s.optString("data", "");
        if (!s.optBoolean("plano", false)) return 0;
        int dias = diasDesde(data);
        return Math.max(0, Math.min(faltam, dias <= 0 ? resta : resta + porDia * dias));
    }

    static int diasDesde(String data) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            long a = f.parse(data).getTime(), b = f.parse(hoje()).getTime();
            return (int) Math.round((b - a) / 86400000.0);
        } catch (Exception e) { return 0; }
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction();
        if (a == null) return;
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        switch (a) {
            case DISPARAR: {
                int i = intent.getIntExtra("i", 0);
                mostrar(ctx, i, false);
                agendar(ctx);
                break;
            }
            case NOITE: {
                JSONObject s = estado(ctx);
                // à noite, só se ainda não leu nada hoje: a sequência está em risco
                if (!hoje().equals(p.getString("lidoEm", "")) && !(hoje().equals(s.optString("data")) && s.optInt("hoje", 0) > 0)) mostrar(ctx, 3, true);
                agendar(ctx);
                break;
            }
            case ADIAR: {
                NotificationManagerCompat.from(ctx).cancel(NOTIF);
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                if (am != null) marcarAlarme(ctx, am, System.currentTimeMillis() + 30 * 60000L, pendente(ctx, DISPARAR, 7830, 9));
                break;
            }
            case LIDO: {
                // "Já li": o app marca o capítulo sugerido como lido na próxima vez que abrir
                JSONObject s = estado(ctx);
                String cap = s.optString("capB", "") + "." + s.optString("capC", "");
                try {
                    JSONArray f = new JSONArray(p.getString("fila", "[]"));
                    if (cap.matches("\\d{1,2}\\.\\d{1,3}")) f.put(new JSONObject().put("lido", cap).put("em", System.currentTimeMillis()));
                    p.edit().putString("fila", f.toString()).putString("lidoEm", hoje()).apply();
                } catch (Exception ignored) { }
                NotificationManagerCompat.from(ctx).cancel(NOTIF);
                LembretePlugin.atualizarWidget(ctx);
                break;
            }
            case APAGADA: {
                // a pessoa arrastou para apagar sem ler: volta mais tarde (no máximo 2 vezes por dia)
                String d = hoje(); int n = d.equals(p.getString("insisteDia", "")) ? p.getInt("insisteN", 0) : 0;
                JSONObject s = estado(ctx);
                if (n < 2 && faltaHoje(s) > 0 && !d.equals(p.getString("lidoEm", ""))) {
                    p.edit().putString("insisteDia", d).putInt("insisteN", n + 1).apply();
                    AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                    if (am != null) marcarAlarme(ctx, am, System.currentTimeMillis() + 2 * 3600000L, pendente(ctx, DISPARAR, 7831, 8));
                }
                break;
            }
            default: break;
        }
    }

    /** Monta e mostra a notificação. i: 0 manhã, 1 tarde, 2 noite, 3 sequência em risco, 8 insistência, 9 adiada. */
    static void mostrar(Context ctx, int i, boolean noite) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!p.getBoolean("ativo", false)) return;
        JSONObject s = estado(ctx);
        int falta = faltaHoje(s);
        boolean plano = s.optBoolean("plano", false);
        boolean silencio = p.getBoolean("silencio", false);
        if (plano && falta <= 0 && !noite) { if (silencio) NotificationManagerCompat.from(ctx).cancel(NOTIF); return; } // meta de hoje cumprida: não incomoda
        criarCanal(ctx);
        int seq = s.optInt("seq", 0);
        String[] titulos = { "☀️ Bom dia! Hora da Palavra", "🌤️ Uma pausa para a leitura", "🌙 Antes de dormir, leia a Bíblia" };
        String titulo;
        if (noite) titulo = seq > 0 ? "🔥 Sua sequência de " + seq + " dia(s) está em risco" : "🌙 Que tal um capítulo antes de dormir?";
        else if (i == 8) titulo = "📖 Ainda dá tempo de ler hoje";
        else titulo = i >= 0 && i < titulos.length ? titulos[i] : titulos[0];
        String sug = s.optString("sugestao", "");
        String corpo = plano ? "Faltam " + falta + " capítulo(s) hoje" + (sug.isEmpty() ? "" : " · comece por " + sug) + (seq > 0 ? " · 🔥 " + seq + " dia(s) seguidos" : "")
            : "Continue em " + s.optString("continuar", "sua leitura") + (seq > 0 ? " · 🔥 " + seq + " dia(s) seguidos" : "");
        String verso = s.optString("verso", "");
        Bitmap img = desenhar(s, falta);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CANAL)
            .setSmallIcon(R.drawable.ic_stat_biblia)
            .setContentTitle(titulo).setContentText(corpo)
            .setLargeIcon(img)
            .setStyle(new NotificationCompat.BigPictureStyle().bigPicture(img).bigLargeIcon((Bitmap) null).setSummaryText(corpo + (verso.isEmpty() ? "" : "\n📜 " + verso)))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setNumber(Math.max(0, falta))
            .setBadgeIconType(NotificationCompat.BADGE_ICON_SMALL)
            .setOnlyAlertOnce(silencio).setSilent(silencio)
            .setAutoCancel(true)
            .setContentIntent(abrirApp(ctx, 7840, plano ? "plano" : "ler"))
            .setDeleteIntent(pendente(ctx, APAGADA, 7841, i));
        String lerDest = s.optString("lerDestino", "");
        b.addAction(0, "📖 Ler agora", abrirApp(ctx, 7842, lerDest.isEmpty() ? "ler" : lerDest));
        String versoDest = s.optString("versoDestino", "");
        if (!versoDest.isEmpty()) b.addAction(0, "🧠 Verso para decorar", abrirApp(ctx, 7843, versoDest));
        b.addAction(0, "⏰ Daqui 30 min", pendente(ctx, ADIAR, 7844, i));
        if (plano && !s.optString("capB", "").isEmpty()) b.addAction(0, "✅ Já li", pendente(ctx, LIDO, 7845, i));
        try { NotificationManagerCompat.from(ctx).notify(NOTIF, b.build()); } catch (SecurityException ignored) { }
        LembretePlugin.atualizarWidget(ctx);
    }

    /** A cada ~15 min: se a notificação está na tela, atualiza o número (sobe quando vira o dia sem ler). */
    static void atualizarNumero(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || Build.VERSION.SDK_INT < 23) return;
        try {
            for (StatusBarNotification sb : nm.getActiveNotifications()) {
                if (sb.getId() != NOTIF) continue;
                JSONObject s = estado(ctx);
                if (faltaHoje(s) != sb.getNotification().number) mostrarSilencioso(ctx);
            }
        } catch (Exception ignored) { }
    }

    static void mostrarSilencioso(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        p.edit().putBoolean("silencio", true).apply();
        mostrar(ctx, 0, false);
        p.edit().putBoolean("silencio", false).apply();
    }

    /** A "telinha" do app dentro da notificação: anel do progresso, meta de hoje, capítulos da vez e sequência. */
    static Bitmap desenhar(JSONObject s, int falta) {
        int W = 1000, H = 480;
        Bitmap bm = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bm);
        Paint fundo = new Paint(Paint.ANTI_ALIAS_FLAG);
        fundo.setShader(new LinearGradient(0, 0, W, H, Color.rgb(250, 241, 224), Color.rgb(240, 222, 190), Shader.TileMode.CLAMP));
        c.drawRect(0, 0, W, H, fundo);
        Paint faixa = new Paint(); faixa.setColor(Color.rgb(122, 74, 32)); c.drawRect(0, 0, W, 14, faixa);
        int pct = Math.max(0, Math.min(100, s.optInt("pct", 0)));
        float cx = 210, cy = 250, r = 150;
        Paint aro = new Paint(Paint.ANTI_ALIAS_FLAG); aro.setStyle(Paint.Style.STROKE); aro.setStrokeWidth(34); aro.setStrokeCap(Paint.Cap.ROUND);
        aro.setColor(Color.rgb(226, 205, 168)); c.drawCircle(cx, cy, r, aro);
        aro.setColor(Color.rgb(200, 145, 63)); c.drawArc(new RectF(cx - r, cy - r, cx + r, cy + r), -90, 360f * pct / 100f, false, aro);
        Paint t = new Paint(Paint.ANTI_ALIAS_FLAG); t.setColor(Color.rgb(70, 42, 16)); t.setTextAlign(Paint.Align.CENTER);
        t.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD)); t.setTextSize(78); c.drawText(pct + "%", cx, cy + 26, t);
        t.setTypeface(Typeface.DEFAULT); t.setTextSize(28); t.setColor(Color.rgb(120, 92, 60)); c.drawText(curto(s.optString("plano_nome", "do plano"), 18), cx, cy + 70, t);
        t.setTextAlign(Paint.Align.LEFT);
        float x = 420;
        t.setColor(Color.rgb(70, 42, 16)); t.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD)); t.setTextSize(58);
        boolean plano = s.optBoolean("plano", false);
        c.drawText(plano ? (falta > 0 ? "Faltam " + falta + " cap. hoje" : "Meta de hoje feita!") : "Hora da Palavra", x, 120, t);
        // barra da meta de hoje
        int meta = Math.max(1, s.optInt("meta", 1)), feitos = Math.max(0, meta - falta);
        Paint barra = new Paint(Paint.ANTI_ALIAS_FLAG); barra.setColor(Color.rgb(226, 205, 168));
        c.drawRoundRect(new RectF(x, 150, W - 50, 186), 18, 18, barra);
        barra.setColor(falta > meta ? Color.rgb(192, 80, 60) : Color.rgb(92, 155, 103));
        c.drawRoundRect(new RectF(x, 150, x + (W - 50 - x) * Math.min(1f, feitos / (float) meta), 186), 18, 18, barra);
        t.setTypeface(Typeface.DEFAULT); t.setTextSize(30); t.setColor(Color.rgb(120, 92, 60));
        c.drawText(plano ? feitos + " de " + meta + " capítulos da meta" + (falta > meta ? " · com atrasados" : "") : "", x, 225, t);
        t.setTextSize(34); t.setColor(Color.rgb(40, 70, 120)); t.setTypeface(Typeface.DEFAULT_BOLD);
        String sug = s.optString("sugestao", "");
        if (!sug.isEmpty()) c.drawText("📖 " + curto(sug, 30), x, 290, t);
        t.setColor(Color.rgb(180, 90, 30));
        int seq = s.optInt("seq", 0);
        c.drawText(seq > 0 ? "🔥 " + seq + " dia(s) seguidos" : "🔥 Comece sua sequência hoje", x, 350, t);
        t.setTypeface(Typeface.create(Typeface.SERIF, Typeface.ITALIC)); t.setTextSize(28); t.setColor(Color.rgb(90, 70, 50));
        String verso = s.optString("verso", "");
        if (!verso.isEmpty()) c.drawText("“" + curto(verso, 46) + "”", x, 420, t);
        return bm;
    }

    static String curto(String s, int n) { return s.length() > n ? s.substring(0, n - 1) + "…" : s; }
}
