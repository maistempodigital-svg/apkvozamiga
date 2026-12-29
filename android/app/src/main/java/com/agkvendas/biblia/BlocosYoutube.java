package com.agkvendas.biblia;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Map;

/** Guarda os períodos em apps de vídeo (YouTube, Instagram, TikTok, Facebook, Kwai…) e se foram "com proveito" (hinos, estudo, conteúdo bíblico) ou "sem proveito". */
public class BlocosYoutube {
    static final int NOTIF = 7720;
    static final String[][] PACOTES = {
        { "com.google.android.youtube", "YouTube" }, { "com.google.android.apps.youtube.music", "YouTube Music" }, { "com.google.android.youtube.tv", "YouTube" }, { "app.revanced.android.youtube", "YouTube" },
        { "com.instagram.android", "Instagram" }, { "com.instagram.lite", "Instagram" },
        { "com.zhiliaoapp.musically", "TikTok" }, { "com.ss.android.ugc.trill", "TikTok" }, { "com.zhiliaoapp.musically.go", "TikTok" },
        { "com.facebook.katana", "Facebook" }, { "com.facebook.lite", "Facebook" },
        { "com.kwai.video", "Kwai" }, { "com.smile.gifmaker", "Kwai" },
        { "com.netflix.mediaclient", "Netflix" }, { "com.amazon.avod.thirdpartyclient", "Prime Video" }, { "com.disney.disneyplus", "Disney+" },
        { "com.globo.globotv", "Globoplay" }, { "tv.twitch.android.app", "Twitch" }, { "com.hbo.hbonow", "Max" }, { "com.wbd.stream", "Max" },
        { "com.pinterest", "Pinterest" }, { "com.snapchat.android", "Snapchat" }, { "com.twitter.android", "X" }, { "com.kwai.bulldog", "Kwai" }
    };

    static String nomeVideo(String pkg) { for (String[] x : PACOTES) if (x[0].equals(pkg)) return x[1]; return null; }
    static boolean ehYoutube(String pkg) { return nomeVideo(pkg) != null; }

    static synchronized JSONArray lista(SharedPreferences p) {
        try { return new JSONArray(p.getString("ytBlocos", "[]")); } catch (Exception e) { return new JSONArray(); }
    }
    static synchronized void salvar(SharedPreferences p, JSONArray a) {
        JSONArray b = new JSONArray(); int ini = Math.max(0, a.length() - 120);
        for (int i = ini; i < a.length(); i++) b.put(a.opt(i));
        p.edit().putString("ytBlocos", b.toString()).apply();
    }
    static synchronized boolean marcar(SharedPreferences p, long id, String tipo) { return marcar(p, id, tipo, -1); }
    /** tipo: "com", "sem", "div" (dividido: comSeg segundos com proveito) ou "" (desfazer). */
    static synchronized boolean marcar(SharedPreferences p, long id, String tipo, long comSeg) {
        JSONArray a = lista(p);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && o.optLong("id") == id) {
                try { o.put("t", tipo); if ("div".equals(tipo)) o.put("com", Math.max(0, Math.min(o.optLong("seg"), comSeg))); else o.remove("com"); } catch (Exception ignored) { }
                salvar(p, a); return true;
            }
        }
        return false;
    }
    /** Segundos "com proveito" entre dois instantes. */
    static long proveito(SharedPreferences p, long de, long ate) {
        JSONArray a = lista(p); long s = 0;
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null || o.optLong("fim") < de || o.optLong("ini") > ate) continue;
            if ("com".equals(o.optString("t"))) s += o.optLong("seg"); else if ("div".equals(o.optString("t"))) s += o.optLong("com");
        }
        return s;
    }

    /** Chamado a cada ~15 min: junta o tempo de YouTube e, quando a pessoa para (ou passa de 30 min), pergunta. */
    static void checar(Context ctx, SharedPreferences p, long agora) {
        long ultimo = p.getLong("ytUltimo", 0);
        if (ultimo <= 0 || agora - ultimo > 6L * 3600000L) { p.edit().putLong("ytUltimo", agora).putLong("ytPend", 0).apply(); return; }
        long seg = 0;
        String apps = p.getString("ytApps", "");
        for (Map.Entry<String, Long> e : UsoApps.segundos(ctx, ultimo, agora).entrySet()) {
            String nome = nomeVideo(e.getKey());
            if (nome == null || e.getValue() <= 0) continue;
            seg += e.getValue();
            if (!(", " + apps + ",").contains(", " + nome + ",")) apps = apps.isEmpty() ? nome : apps + ", " + nome;
        }
        long pend = p.getLong("ytPend", 0), ini = p.getLong("ytIni", 0);
        if (seg > 0 && pend == 0) ini = ultimo;
        pend += seg;
        boolean parou = seg < 60, longo = pend >= 30 * 60;
        if (pend >= 5 * 60 && (parou || longo)) {
            long id = agora;
            try {
                JSONArray a = lista(p);
                a.put(new JSONObject().put("id", id).put("ini", ini).put("fim", agora).put("seg", pend).put("t", "").put("app", apps.isEmpty() ? "vídeos" : apps));
                salvar(p, a);
            } catch (Exception ignored) { }
            perguntar(ctx, id, pend, apps.isEmpty() ? "vídeos" : apps);
            pend = 0; ini = 0; apps = "";
        } else if (parou) { pend = 0; ini = 0; apps = ""; }
        p.edit().putLong("ytUltimo", agora).putLong("ytPend", pend).putLong("ytIni", ini).putString("ytApps", apps).apply();
    }

    static void perguntar(Context ctx, long id, long seg, String apps) {
        String corpo = "Foram " + AlertaTempoReceiver.tempo(seg) + " em " + apps + ". Foi com proveito (hinos, estudo, conteúdo bíblico) ou sem proveito? Se foi um pouco de cada, toque em Dividir.";
        PendingIntent com = PendingIntent.getBroadcast(ctx, (int) (id % 100000) * 2, new Intent(ctx, YoutubeReceiver.class).setAction(YoutubeReceiver.ACAO).putExtra("id", id).putExtra("tipo", "com"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent sem = PendingIntent.getBroadcast(ctx, (int) (id % 100000) * 2 + 1, new Intent(ctx, YoutubeReceiver.class).setAction(YoutubeReceiver.ACAO).putExtra("id", id).putExtra("tipo", "sem"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent dividir = PendingIntent.getActivity(ctx, 7721, new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("destino", "tempo"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlertaTempoReceiver.notificar(ctx, NOTIF, "📺 Esse tempo em " + apps + " foi com proveito?", corpo, new String[] { "🙏 Com proveito", "📱 Sem proveito", "✂️ Dividir" }, new PendingIntent[] { com, sem, dividir });
    }
}
