package com.agkvendas.biblia;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Process;

import java.util.Calendar;
import java.util.HashMap;
import java.util.Map;

/** Cálculo do tempo de uso de cada app (só leitura, tudo fica no aparelho). */
public final class UsoApps {
    private UsoApps() {}

    public static boolean temPermissao(Context ctx) {
        AppOpsManager ops = (AppOpsManager) ctx.getSystemService(Context.APP_OPS_SERVICE);
        if (ops == null) return false;
        int modo;
        if (Build.VERSION.SDK_INT >= 29) {
            modo = ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.getPackageName());
        } else {
            modo = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.getPackageName());
        }
        return modo == AppOpsManager.MODE_ALLOWED;
    }

    public static long inicioDoDia(long quando) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(quando);
        c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
        return c.getTimeInMillis();
    }

    /** Segundos em primeiro plano de cada app entre inicio e fim. */
    public static Map<String, Long> segundos(Context ctx, long inicio, long fim) {
        Map<String, Long> total = new HashMap<>();
        if (!temPermissao(ctx)) return total;
        UsageStatsManager usm = (UsageStatsManager) ctx.getSystemService(Context.USAGE_STATS_SERVICE);
        if (usm == null) return total;
        UsageEvents eventos = usm.queryEvents(inicio, fim);
        Map<String, Integer> abertas = new HashMap<>();
        Map<String, Long> desde = new HashMap<>();
        UsageEvents.Event e = new UsageEvents.Event();
        while (eventos.hasNextEvent()) {
            eventos.getNextEvent(e);
            String pkg = e.getPackageName();
            long t = e.getTimeStamp();
            int tipo = e.getEventType();
            if (tipo == UsageEvents.Event.MOVE_TO_FOREGROUND) { // ACTIVITY_RESUMED
                int n = abertas.containsKey(pkg) ? abertas.get(pkg) : 0;
                if (n == 0) desde.put(pkg, t);
                abertas.put(pkg, n + 1);
            } else if (tipo == UsageEvents.Event.MOVE_TO_BACKGROUND) { // ACTIVITY_PAUSED
                int n = abertas.containsKey(pkg) ? abertas.get(pkg) : 0;
                if (n <= 0) continue;
                if (n == 1) { somar(total, pkg, t - desde.get(pkg)); desde.remove(pkg); abertas.remove(pkg); }
                else abertas.put(pkg, n - 1);
            } else if (tipo == 16 /* SCREEN_NON_INTERACTIVE */ || tipo == 26 /* DEVICE_SHUTDOWN */) {
                for (Map.Entry<String, Long> d : desde.entrySet()) somar(total, d.getKey(), t - d.getValue());
                desde.clear(); abertas.clear();
            }
        }
        for (Map.Entry<String, Long> d : desde.entrySet()) somar(total, d.getKey(), fim - d.getValue());
        return total;
    }

    /** App que está na tela agora (ou null). */
    public static String appNaTela(Context ctx) {
        if (!temPermissao(ctx)) return null;
        UsageStatsManager usm = (UsageStatsManager) ctx.getSystemService(Context.USAGE_STATS_SERVICE);
        if (usm == null) return null;
        long agora = System.currentTimeMillis();
        UsageEvents eventos = usm.queryEvents(agora - 30 * 60 * 1000L, agora);
        String atual = null;
        UsageEvents.Event e = new UsageEvents.Event();
        while (eventos.hasNextEvent()) {
            eventos.getNextEvent(e);
            int tipo = e.getEventType();
            if (tipo == UsageEvents.Event.MOVE_TO_FOREGROUND) atual = e.getPackageName();
            else if (tipo == 16) atual = null;
        }
        return atual;
    }

    public static String nome(Context ctx, String pkg) {
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            return String.valueOf(pm.getApplicationLabel(ai));
        } catch (Exception ex) {
            return pkg;
        }
    }

    public static boolean ehSistema(Context ctx, String pkg) {
        try {
            PackageManager pm = ctx.getPackageManager();
            if (pm.getLaunchIntentForPackage(pkg) == null) return true; // sem ícone: serviço/teclado/launcher interno
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            return (ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0 && (ai.flags & ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) == 0
                && !pkg.startsWith("com.google.android.youtube");
        } catch (Exception ex) {
            return true;
        }
    }

    private static void somar(Map<String, Long> m, String pkg, long ms) {
        if (ms <= 0) return;
        long s = ms / 1000L;
        m.put(pkg, (m.containsKey(pkg) ? m.get(pkg) : 0L) + s);
    }
}
