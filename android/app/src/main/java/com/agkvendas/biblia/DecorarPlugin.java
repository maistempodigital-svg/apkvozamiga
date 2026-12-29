package com.agkvendas.biblia;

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
import org.json.JSONObject;

/** Ponte entre o app (JS) e o aviso "Decorar versos". */
@CapacitorPlugin(name = "Decorar")
public class DecorarPlugin extends Plugin {

    @PluginMethod
    public void permissao(PluginCall call) {
        JSObject r = new JSObject();
        r.put("sobre", DecorarNativo.podeSobrepor(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void pedirPermissao(PluginCall call) {
        try {
            Intent it = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(it);
            call.resolve();
        } catch (Exception e) { call.reject("Não deu para abrir a permissão"); }
    }

    /** Guarda os versos pendentes, os horários e se o aviso fica por cima de outros apps. */
    @PluginMethod
    public void salvar(PluginCall call) {
        try {
            JSArray itens = call.getArray("itens");
            JSArray horas = call.getArray("horas");
            SharedPreferences.Editor e = DecorarNativo.prefs(getContext()).edit();
            e.putString("pendentes", itens == null ? "[]" : itens.toString());
            e.putString("horas", horas == null ? "[]" : horas.toString());
            e.putBoolean("sobre", Boolean.TRUE.equals(call.getBoolean("sobre", false)));
            e.putInt("pos", 0);
            e.apply();
            DecorarNativo.reagendar(getContext());
            call.resolve();
        } catch (Exception e) { call.reject("Não deu para salvar"); }
    }

    /** Devolve as respostas dadas no aviso (Sei de cor / Ainda não) e limpa a fila. */
    @PluginMethod
    public void pegarRespostas(PluginCall call) {
        SharedPreferences p = DecorarNativo.prefs(getContext());
        JSObject r = new JSObject();
        try {
            JSONArray fila = new JSONArray(p.getString("respostas", "[]"));
            JSArray out = new JSArray();
            for (int i = 0; i < fila.length(); i++) out.put(fila.getJSONObject(i));
            r.put("respostas", out);
            p.edit().putString("respostas", "[]").apply();
        } catch (Exception e) { r.put("respostas", new JSArray()); }
        call.resolve(r);
    }

    @PluginMethod
    public void mostrarAgora(PluginCall call) {
        DecorarNativo.prefs(getContext()).edit().putInt("pos", 0).apply();
        DecorarNativo.mostrar(getContext());
        call.resolve();
    }
}
