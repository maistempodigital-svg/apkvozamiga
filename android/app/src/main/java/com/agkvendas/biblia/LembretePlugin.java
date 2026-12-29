package com.agkvendas.biblia;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

/** Lembretes fortes + tela "Ativar tudo" (permissões) + widget. */
@CapacitorPlugin(name = "Lembrete")
public class LembretePlugin extends Plugin {

    /** O app manda o estado do plano (o que falta, sugestão, verso do dia…) e os horários. */
    @PluginMethod
    public void salvar(PluginCall call) {
        SharedPreferences.Editor ed = getContext().getSharedPreferences(LembreteReceiver.PREFS, Context.MODE_PRIVATE).edit();
        ed.putBoolean("ativo", Boolean.TRUE.equals(call.getBoolean("ativo", false)));
        JSArray horas = call.getArray("horas", new JSArray());
        JSONArray hs = new JSONArray();
        try { for (int i = 0; i < horas.length() && i < 4; i++) { String h = horas.getString(i); if (h != null && h.matches("([01]\\d|2[0-3]):[0-5]\\d")) hs.put(h); } } catch (Exception ignored) { }
        ed.putString("horas", hs.toString());
        JSObject e = call.getObject("estado", new JSObject());
        JSONObject s = new JSONObject();
        try {
            s.put("plano", Boolean.TRUE.equals(e.getBool("plano")));
            for (String k : new String[] { "resta", "porDia", "meta", "faltamTotal", "pct", "seq", "hoje" }) s.put(k, Math.max(0, Math.min(99999, e.optInt(k, 0))));
            for (String k : new String[] { "data", "sugestao", "verso", "continuar", "plano_nome", "lerDestino", "versoDestino", "capB", "capC" }) {
                String v = e.optString(k, ""); s.put(k, v.length() > 160 ? v.substring(0, 160) : v);
            }
            if (!s.optString("lerDestino").matches("|[a-z]{2,12}(:[0-9.]{1,14})?")) s.put("lerDestino", "");
            if (!s.optString("versoDestino").matches("|[a-z]{2,12}(:[0-9.]{1,14})?")) s.put("versoDestino", "");
        } catch (Exception ignored) { }
        ed.putString("estado", s.toString());
        ed.apply();
        LembreteReceiver.agendar(getContext());
        LembreteReceiver.atualizarNumero(getContext());
        atualizarWidget(getContext());
        call.resolve();
    }

    /** Ações feitas pela notificação com o app fechado (ex.: "Já li"), para o app aplicar. */
    @PluginMethod
    public void pegarFila(PluginCall call) {
        SharedPreferences p = getContext().getSharedPreferences(LembreteReceiver.PREFS, Context.MODE_PRIVATE);
        String f = p.getString("fila", "[]");
        p.edit().putString("fila", "[]").apply();
        JSObject r = new JSObject();
        try { r.put("fila", new JSArray(f)); } catch (Exception e) { r.put("fila", new JSArray()); }
        call.resolve(r);
    }

    /** Quais permissões já estão liberadas. */
    @PluginMethod
    public void status(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();
        r.put("notificacoes", NotificationManagerCompat.from(ctx).areNotificationsEnabled());
        boolean salta = true;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null) {
            LembreteReceiver.criarCanal(ctx);
            NotificationChannel c = nm.getNotificationChannel(LembreteReceiver.CANAL);
            salta = c != null && c.getImportance() >= NotificationManager.IMPORTANCE_HIGH;
        }
        r.put("salta", salta);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        r.put("exatos", Build.VERSION.SDK_INT < 31 || (am != null && am.canScheduleExactAlarms()));
        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        r.put("bateria", Build.VERSION.SDK_INT < 23 || (pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName())));
        r.put("uso", UsoApps.temPermissao(ctx));
        r.put("restritas", Build.VERSION.SDK_INT >= 33); // a trava dos "3 pontinhos" só aparece depois que o Android bloqueia algo
        boolean foraDeUso = true; // true = o Android NÃO vai pausar o app nem tirar as permissões
        if (Build.VERSION.SDK_INT >= 30) { try { foraDeUso = ctx.getPackageManager().isAutoRevokeWhitelisted(); } catch (Exception ignored) { } }
        r.put("foraDeUso", foraDeUso);
        r.put("android", Build.VERSION.SDK_INT);
        call.resolve(r);
    }

    /** Abre a tela certa do Android para a pessoa liberar. */
    @PluginMethod
    public void abrir(PluginCall call) {
        Context ctx = getContext();
        String qual = call.getString("qual", "");
        Intent i;
        String pkg = ctx.getPackageName();
        switch (qual == null ? "" : qual) {
            case "restritas": // tela do app: ⋮ (3 pontinhos) → Permitir configurações restritas
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)); break;
            case "notificacoes":
                i = Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
                    : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)); break;
            case "salta":
                LembreteReceiver.criarCanal(ctx);
                i = Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg).putExtra(Settings.EXTRA_CHANNEL_ID, LembreteReceiver.CANAL)
                    : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)); break;
            case "exatos":
                i = Build.VERSION.SDK_INT >= 31 ? new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + pkg))
                    : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)); break;
            case "bateria":
                i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS); break;
            case "uso":
                i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS); break;
            case "foraDeUso": // "Gerenciar o app fora de uso" / "Pausar atividade no app se não for usado"
                i = Build.VERSION.SDK_INT >= 30 ? new Intent(Intent.ACTION_AUTO_REVOKE_PERMISSIONS, Uri.parse("package:" + pkg))
                    : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)); break;
            default:
                call.reject("?"); return;
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { ctx.startActivity(i); }
        catch (Exception e) {
            try { ctx.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
        }
        call.resolve();
    }

    /** Mostra agora um exemplo do lembrete, para a pessoa ver como fica. */
    @PluginMethod
    public void testar(PluginCall call) {
        SharedPreferences p = getContext().getSharedPreferences(LembreteReceiver.PREFS, Context.MODE_PRIVATE);
        boolean ativo = p.getBoolean("ativo", false);
        p.edit().putBoolean("ativo", true).apply();
        LembreteReceiver.mostrar(getContext(), 0, true);
        p.edit().putBoolean("ativo", ativo).apply();
        call.resolve();
    }

    static void atualizarWidget(Context ctx) {
        try {
            AppWidgetManager wm = AppWidgetManager.getInstance(ctx);
            int[] ids = wm.getAppWidgetIds(new ComponentName(ctx, WidgetBiblia.class));
            if (ids.length > 0) WidgetBiblia.atualizar(ctx, wm, ids);
        } catch (Exception ignored) { }
    }
}
