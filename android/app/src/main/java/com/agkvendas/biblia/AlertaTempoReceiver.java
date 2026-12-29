package com.agkvendas.biblia;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** A cada ~15 min confere o tempo em apps de vídeo e, se passou do limite, lembra da Palavra. À noite manda o resumo do dia. */
public class AlertaTempoReceiver extends BroadcastReceiver {
    static final String CANAL = "tempo_apps";
    static final String ACAO = "com.agkvendas.biblia.CHECAR_TEMPO";

    public static void agendar(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(ctx, AlertaTempoReceiver.class).setAction(ACAO);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 7701, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        SharedPreferences p = ctx.getSharedPreferences(UsoPlugin.PREFS, Context.MODE_PRIVATE);
        if (!p.getBoolean("ativo", false)) return;
        am.setInexactRepeating(AlarmManager.ELAPSED_REALTIME, SystemClock.elapsedRealtime() + AlarmManager.INTERVAL_FIFTEEN_MINUTES,
            AlarmManager.INTERVAL_FIFTEEN_MINUTES, pi);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (!ACAO.equals(intent.getAction())) return;
        final PendingResult pr = goAsync();
        new Thread(() -> { try { checar(ctx.getApplicationContext()); } catch (Exception ignored) { } finally { pr.finish(); } }).start();
    }

    static void checar(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(UsoPlugin.PREFS, Context.MODE_PRIVATE);
        try { LembreteReceiver.atualizarNumero(ctx); } catch (Exception ignored) { }
        if (!p.getBoolean("ativo", false) || !UsoApps.temPermissao(ctx)) return;
        long agora = System.currentTimeMillis();
        String hoje = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(agora));
        Map<String, Long> seg = UsoApps.segundos(ctx, UsoApps.inicioDoDia(agora), agora);
        Set<String> vigiados = new HashSet<>();
        try { JSONArray a = new JSONArray(p.getString("pacotes", "[]")); for (int i = 0; i < a.length(); i++) vigiados.add(a.getString(i)); } catch (Exception ignored) { }
        long video = 0, outros = 0; List<String> nomes = new ArrayList<>();
        for (Map.Entry<String, Long> e : seg.entrySet()) {
            String pkg = e.getKey();
            if (pkg.equals(ctx.getPackageName())) continue;
            if (vigiados.contains(pkg)) { video += e.getValue(); if (e.getValue() >= 300 && nomes.size() < 3) nomes.add(UsoApps.nome(ctx, pkg)); }
            else if (!UsoApps.ehSistema(ctx, pkg)) outros += e.getValue();
        }
        // YouTube "com proveito" (hinos, estudo bíblico) não conta como tempo perdido
        try { BlocosYoutube.checar(ctx, p, agora); } catch (Exception ignored) { }
        video = Math.max(0, video - BlocosYoutube.proveito(p, UsoApps.inicioDoDia(agora), agora));
        long biblia = seg.containsKey(ctx.getPackageName()) ? seg.get(ctx.getPackageName()) : 0;
        if (hoje.equals(p.getString("bibliaData", ""))) biblia = Math.max(biblia, p.getLong("bibliaSeg", 0));
        String dica = p.getString("dica", "");

        // 1) alerta enquanto está num app vigiado
        String naTela = UsoApps.appNaTela(ctx);
        long ultimo = p.getLong("ultimoAlerta", 0);
        int limite = p.getInt("limiteMin", 30) * 60, intervalo = p.getInt("intervaloMin", 45) * 60000;
        if (naTela != null && vigiados.contains(naTela) && video >= limite && video > biblia && agora - ultimo >= intervalo) {
            String titulo = "📱 " + tempo(video) + " em vídeos hoje · 📖 " + tempo(biblia) + " na Palavra";
            String eq = equivalencia(p, video);
            String dez = equivalencia(p, 600);
            String corpo = (nomes.isEmpty() ? "" : String.join(", ", nomes) + ". ")
                + (eq != null ? "Essas " + tempo(video) + ", lendo devagar (modo iniciante), dariam para ler " + eq + ". " : "")
                + "Que tal trocar os próximos 10 minutos" + (dez == null ? " por um momento com Deus" : dez.startsWith("o livro") ? " pel" + dez : " por " + dez) + "?";
            notificar(ctx, 7711, titulo, corpo);
            p.edit().putLong("ultimoAlerta", agora).apply();
        }

        // 2) resumo do dia à noite (uma vez por dia)
        int hora = Calendar.getInstance().get(Calendar.HOUR_OF_DAY), resumoHora = p.getInt("resumoHora", 21);
        if (resumoHora >= 0 && hora >= resumoHora && !hoje.equals(p.getString("resumoEnviado", ""))) {
            String eq = video > biblia ? equivalencia(p, video - biblia) : null;
            long semana = 0;
            try {
                Map<String, Long> s7 = UsoApps.segundos(ctx, UsoApps.inicioDoDia(agora) - 6L * 86400000L, agora);
                for (Map.Entry<String, Long> e : s7.entrySet()) if (vigiados.contains(e.getKey())) semana += e.getValue();
            } catch (Exception ignored) { }
            semana = Math.max(0, semana - BlocosYoutube.proveito(p, UsoApps.inicioDoDia(agora) - 6L * 86400000L, agora));
            long proveitoHoje = BlocosYoutube.proveito(p, UsoApps.inicioDoDia(agora), agora);
            int pendentes = 0; JSONArray bl = BlocosYoutube.lista(p);
            for (int i = 0; i < bl.length(); i++) { org.json.JSONObject o = bl.optJSONObject(i); if (o != null && o.optString("t").isEmpty() && o.optLong("fim") >= UsoApps.inicioDoDia(agora)) pendentes++; }
            String eqSemana = semana >= 3600 ? equivalencia(p, semana) : null;
            String corpo = "📖 Na Palavra: " + tempo(biblia) + " · 📱 Vídeos: " + tempo(video) + " · Outros apps: " + tempo(outros) + ". "
                + (biblia >= video ? "Que bênção! A Palavra ganhou hoje 🙌"
                    : (eq != null ? "O tempo a mais nos vídeos (" + tempo(video - biblia) + "), lendo devagar, teria dado " + eq + ". " : "")
                      + "Amanhã, que tal começar o dia lendo antes de abrir os vídeos?")
                + (eqSemana != null ? " Nesta semana: " + tempo(semana) + " em vídeos = " + eqSemana + "." : "")
                + (proveitoHoje >= 60 ? " 🙏 YouTube com proveito hoje: " + tempo(proveitoHoje) + "." : "")
                + (pendentes > 0 ? " Falta marcar " + pendentes + " período" + (pendentes > 1 ? "s" : "") + " do YouTube: toque para marcar." : "");
            notificar(ctx, 7712, "🌙 Seu dia com a Bíblia", corpo);
            p.edit().putString("resumoEnviado", hoje).apply();
        }
    }

    /** Quanto daria para ler da Bíblia nesse tempo, no modo iniciante (120 palavras/min). */
    static String equivalencia(SharedPreferences p, long seg) {
        try {
            JSONArray l = new JSONArray(p.getString("livrosIni", "[]"));
            if (l.length() < 66) return null;
            double min = seg / 60.0, total = 0; int capsTotal = 0; String melhor = null; double melhorMin = 0; int melhorCaps = 0;
            for (int i = 0; i < l.length(); i++) {
                JSONArray x = l.getJSONArray(i); double m = x.getDouble(1); int c = x.getInt(2);
                total += m; capsTotal += c;
                if (m <= min && m > melhorMin) { melhorMin = m; melhor = x.getString(0); melhorCaps = c; }
            }
            if (total <= 0 || min < 1) return null;
            int caps = (int) Math.floor(min / (total / capsTotal));
            double pct = min / total * 100;
            String s = melhor != null ? "o livro de " + melhor + " inteiro (" + melhorCaps + " capítulo" + (melhorCaps > 1 ? "s" : "") + ")"
                + (caps > melhorCaps ? ", ou " + caps + " capítulos" : "")
                : Math.max(1, caps) + " capítulo" + (caps > 1 ? "s" : "");
            if (pct >= 1) s += " (" + String.format(new Locale("pt", "BR"), pct < 10 ? "%.1f" : "%.0f", pct) + "% da Bíblia toda)";
            return s;
        } catch (Exception e) { return null; }
    }

    static String tempo(long s) {
        long m = Math.round(s / 60.0);
        if (m < 60) return m + " min";
        return (m / 60) + "h" + (m % 60 == 0 ? "" : String.format(Locale.US, "%02d", m % 60));
    }

    static void notificar(Context ctx, int id, String titulo, String corpo) { notificar(ctx, id, titulo, corpo, null, null); }
    static void notificar(Context ctx, int id, String titulo, String corpo, String[] botoes, PendingIntent[] acoes) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CANAL) == null) {
            NotificationChannel c = new NotificationChannel(CANAL, "Tempo com a Bíblia x outros apps", NotificationManager.IMPORTANCE_DEFAULT);
            c.setDescription("Lembretes quando os vídeos passam do tempo e o resumo da noite");
            nm.createNotificationChannel(c);
        }
        Intent abrir = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra("destino", "tempo");
        PendingIntent pi = PendingIntent.getActivity(ctx, id, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CANAL)
            .setSmallIcon(R.drawable.ic_stat_biblia)
            .setContentTitle(titulo).setContentText(corpo)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(corpo))
            .setContentIntent(pi).setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT);
        if (botoes != null && acoes != null) for (int i = 0; i < botoes.length && i < acoes.length; i++) b.addAction(0, botoes[i], acoes[i]);
        try { NotificationManagerCompat.from(ctx).notify(id, b.build()); } catch (SecurityException ignored) { }
    }
}
