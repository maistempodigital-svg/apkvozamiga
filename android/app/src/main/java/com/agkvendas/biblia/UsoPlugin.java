package com.agkvendas.biblia;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Ponte entre o app (JavaScript) e o tempo de uso do Android. */
@CapacitorPlugin(name = "Uso")
public class UsoPlugin extends Plugin {
    static final String PREFS = "uso_tempo";

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("permitido", UsoApps.temPermissao(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void abrirPermissao(PluginCall call) {
        Context ctx = getContext();
        try {
            Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            i.setData(Uri.parse("package:" + ctx.getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
        } catch (Exception e) {
            Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
        }
        call.resolve();
    }

    /** Uso dos últimos N dias (máx. 10), cada dia com os apps e segundos. */
    @PluginMethod
    public void usoDias(PluginCall call) {
        int dias = Math.max(1, Math.min(10, call.getInt("dias", 1)));
        Context ctx = getContext();
        JSObject r = new JSObject();
        r.put("permitido", UsoApps.temPermissao(ctx));
        JSArray lista = new JSArray();
        if (UsoApps.temPermissao(ctx)) {
            long agora = System.currentTimeMillis();
            long hoje = UsoApps.inicioDoDia(agora);
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            for (int k = dias - 1; k >= 0; k--) {
                long ini = UsoApps.inicioDoDia(hoje - k * 86400000L + 3600000L);
                long fim = k == 0 ? agora : UsoApps.inicioDoDia(ini + 26 * 3600000L);
                Map<String, Long> seg = UsoApps.segundos(ctx, ini, fim);
                JSObject dia = new JSObject();
                dia.put("data", f.format(new Date(ini)));
                JSArray apps = new JSArray();
                for (Map.Entry<String, Long> en : seg.entrySet()) {
                    if (en.getValue() < 30) continue;
                    String pkg = en.getKey();
                    if (!pkg.equals(ctx.getPackageName()) && UsoApps.ehSistema(ctx, pkg)) continue;
                    JSObject a = new JSObject();
                    a.put("pacote", pkg);
                    a.put("nome", UsoApps.nome(ctx, pkg));
                    a.put("seg", en.getValue());
                    apps.put(a);
                }
                dia.put("apps", apps);
                lista.put(dia);
            }
        }
        r.put("dias", lista);
        call.resolve(r);
    }

    /** Guarda as escolhas dos alertas e liga/desliga a checagem periódica. */
    @PluginMethod
    public void configurar(PluginCall call) {
        SharedPreferences.Editor ed = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        ed.putBoolean("ativo", Boolean.TRUE.equals(call.getBoolean("ativo", false)));
        ed.putInt("limiteMin", Math.max(5, Math.min(600, call.getInt("limiteMin", 30))));
        ed.putInt("intervaloMin", Math.max(15, Math.min(600, call.getInt("intervaloMin", 45))));
        ed.putInt("resumoHora", Math.max(-1, Math.min(23, call.getInt("resumoHora", 21))));
        ed.putString("dica", limitar(call.getString("dica", ""), 140));
        String livros = call.getString("livros", "");
        if (livros != null && livros.length() > 20 && livros.length() < 8000) { try { if (new JSONArray(livros).length() == 66) ed.putString("livrosIni", livros); } catch (Exception ignored) { } }
        JSArray pacotes = call.getArray("pacotes", new JSArray());
        List<String> ps = new ArrayList<>();
        try { for (int i = 0; i < pacotes.length() && i < 40; i++) { String p = pacotes.getString(i); if (p != null && p.matches("[A-Za-z0-9_.]{3,120}")) ps.add(p); } } catch (Exception ignored) { }
        ed.putString("pacotes", new JSONArray(ps).toString());
        ed.apply();
        AlertaTempoReceiver.agendar(getContext());
        call.resolve();
    }

    /** O app avisa quanto tempo de Bíblia (app + papel) teve hoje, para o resumo da noite. */
    @PluginMethod
    public void bibliaHoje(PluginCall call) {
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("bibliaData", limitar(call.getString("data", ""), 10))
            .putLong("bibliaSeg", Math.max(0, Math.min(86400, call.getInt("seg", 0))))
            .putString("dica", limitar(call.getString("dica", ""), 140))
            .apply();
        call.resolve();
    }

    /** Para qual tela a última notificação tocada quer levar (e apaga, para não repetir). */
    @PluginMethod
    public void pegarDestino(PluginCall call) {
        SharedPreferences p = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String d = p.getString("destino", "");
        p.edit().remove("destino").apply();
        JSObject r = new JSObject();
        r.put("ir", d);
        call.resolve(r);
    }

    private static String limitar(String s, int n) { if (s == null) return ""; return s.length() > n ? s.substring(0, n) : s; }

    // ---------- YouTube com proveito / sem proveito ----------
    @PluginMethod
    public void ytBlocos(PluginCall call) {
        SharedPreferences p = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSObject r = new JSObject();
        try { r.put("blocos", new JSArray(BlocosYoutube.lista(p).toString())); } catch (Exception e) { r.put("blocos", new JSArray()); }
        call.resolve(r);
    }
    @PluginMethod
    public void ytMarcar(PluginCall call) {
        Long id = call.getLong("id"); String tipo = call.getString("tipo", ""); Long comSeg = call.getLong("com", -1L);
        if (id == null || !("com".equals(tipo) || "sem".equals(tipo) || "div".equals(tipo) || "".equals(tipo))) { call.reject("Pedido inválido"); return; }
        boolean ok = BlocosYoutube.marcar(getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE), id, tipo, comSeg == null ? -1 : comSeg);
        android.app.NotificationManager nm = (android.app.NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        if (ok && nm != null) nm.cancel(BlocosYoutube.NOTIF);
        JSObject r = new JSObject(); r.put("ok", ok); call.resolve(r);
    }
}
