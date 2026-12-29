package com.agkvendas.biblia;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import org.json.JSONObject;

/** Widget da tela inicial: progresso do plano, meta de hoje, sequência, verso do dia e botão "Ler agora". */
public class WidgetBiblia extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager wm, int[] ids) { atualizar(ctx, wm, ids); }

    static void atualizar(Context ctx, AppWidgetManager wm, int[] ids) {
        JSONObject s = LembreteReceiver.estado(ctx);
        int falta = LembreteReceiver.faltaHoje(s), meta = Math.max(1, s.optInt("meta", 1)), pct = Math.max(0, Math.min(100, s.optInt("pct", 0))), seq = s.optInt("seq", 0);
        boolean plano = s.optBoolean("plano", false);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_biblia);
            v.setTextViewText(R.id.wTitulo, plano ? (falta > 0 ? "📖 Faltam " + falta + " cap. hoje" : "✅ Meta de hoje feita!") : "📖 Hora da Palavra");
            v.setProgressBar(R.id.wBarra, 100, pct, false);
            v.setTextViewText(R.id.wInfo, (plano ? pct + "% de " + s.optString("plano_nome", "seu plano") + " · " : "") + (seq > 0 ? "🔥 " + seq + " dia(s)" : "🔥 comece hoje"));
            String sug = s.optString("sugestao", "");
            v.setTextViewText(R.id.wSug, sug.isEmpty() ? s.optString("continuar", "") : "Comece por " + sug);
            String verso = s.optString("verso", "");
            v.setTextViewText(R.id.wVerso, verso.isEmpty() ? "" : "“" + LembreteReceiver.curto(verso, 90) + "”");
            String ler = s.optString("lerDestino", "");
            PendingIntent pi = LembreteReceiver.abrirApp(ctx, 7850, ler.isEmpty() ? "ler" : ler);
            v.setOnClickPendingIntent(R.id.wLer, pi);
            v.setOnClickPendingIntent(R.id.wRaiz, LembreteReceiver.abrirApp(ctx, 7851, plano ? "plano" : "ler"));
            String vd = s.optString("versoDestino", "");
            if (!vd.isEmpty()) v.setOnClickPendingIntent(R.id.wVerso, LembreteReceiver.abrirApp(ctx, 7852, vd));
            wm.updateAppWidget(id, v);
        }
    }
}
