package com.agkvendas.biblia;

import android.app.WallpaperManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Troca o papel de parede (tela normal e/ou tela de bloqueio) pela imagem do verso. */
@CapacitorPlugin(name = "Papel")
public class PapelPlugin extends Plugin {

    @PluginMethod
    public void definir(PluginCall call) {
        try {
            String data = call.getString("png", "");
            int i = data.indexOf(',');
            if (i >= 0) data = data.substring(i + 1);
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (bmp == null) { call.reject("Imagem inválida"); return; }
            boolean tela = Boolean.TRUE.equals(call.getBoolean("tela", false));
            boolean bloq = Boolean.TRUE.equals(call.getBoolean("bloqueio", false));
            if (bloq && Build.VERSION.SDK_INT < Build.VERSION_CODES.N) {
                call.reject("A tela de bloqueio precisa do Android 7 ou mais novo");
                return;
            }
            WallpaperManager wm = WallpaperManager.getInstance(getContext());
            if (tela && bloq) wm.setBitmap(bmp, null, true, WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
            else if (bloq) wm.setBitmap(bmp, null, true, WallpaperManager.FLAG_LOCK);
            else if (tela) wm.setBitmap(bmp);
            call.resolve(new JSObject());
        } catch (Exception e) {
            call.reject("Não deu para trocar o papel de parede");
        }
    }
}
