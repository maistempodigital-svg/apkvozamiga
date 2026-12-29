package com.agkvendas.biblia;

import android.Manifest;
import android.content.res.AssetManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;
import org.vosk.android.RecognitionListener;
import org.vosk.android.SpeechService;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * "Ouvido" do app: transforma a fala em texto no próprio celular (Vosk, modelo em português embutido).
 * Não usa o Google, não precisa de internet nem de chave, e a voz não sai do aparelho.
 */
@CapacitorPlugin(name = "Ouvido", permissions = { @Permission(alias = "microfone", strings = { Manifest.permission.RECORD_AUDIO }) })
public class OuvidoPlugin extends Plugin {
    private static final String VERSAO = "vosk-model-small-pt-0.3";
    private static volatile Model modelo = null;
    private SpeechService servico = null;
    private final StringBuilder texto = new StringBuilder();
    private volatile String ultimoParcial = "";
    private CountDownLatch fim = null;

    // ---------- preparar: copia o modelo dos assets uma vez e carrega ----------
    private static synchronized Model carregar(android.content.Context ctx) throws Exception {
        if (modelo != null) return modelo;
        File pasta = new File(ctx.getFilesDir(), "vosk-pt");
        File marca = new File(pasta, ".versao");
        boolean pronto = false;
        if (marca.exists()) { try (InputStream in = new java.io.FileInputStream(marca)) { byte[] b = new byte[64]; int n = in.read(b); pronto = n > 0 && new String(b, 0, n).trim().equals(VERSAO); } }
        if (!pronto) {
            apagar(pasta);
            copiarAssets(ctx.getAssets(), "vosk-pt", pasta);
            try (OutputStream o = new FileOutputStream(marca)) { o.write(VERSAO.getBytes()); }
        }
        modelo = new Model(pasta.getAbsolutePath());
        return modelo;
    }
    private static void copiarAssets(AssetManager am, String origem, File destino) throws Exception {
        String[] itens = am.list(origem);
        if (itens == null || itens.length == 0) {
            destino.getParentFile().mkdirs();
            try (InputStream in = am.open(origem); OutputStream out = new FileOutputStream(destino)) { byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n); }
            return;
        }
        destino.mkdirs();
        for (String i : itens) copiarAssets(am, origem + "/" + i, new File(destino, i));
    }
    private static void apagar(File f) { if (f.isDirectory()) { File[] fs = f.listFiles(); if (fs != null) for (File x : fs) apagar(x); } f.delete(); }

    @PluginMethod
    public void preparar(PluginCall call) {
        new Thread(() -> {
            try { carregar(getContext()); call.resolve(); }
            catch (Throwable e) { call.reject("Não consegui preparar o ouvido do app"); }
        }).start();
    }

    // ---------- ouvir ----------
    @PluginMethod
    public void ouvir(PluginCall call) {
        if (getPermissionState("microfone") != PermissionState.GRANTED) { requestPermissionForAlias("microfone", call, "aposPermissao"); return; }
        comecar(call);
    }
    @PermissionCallback
    private void aposPermissao(PluginCall call) {
        if (getPermissionState("microfone") == PermissionState.GRANTED) comecar(call);
        else call.reject("SEM_MICROFONE");
    }
    private void comecar(PluginCall call) {
        new Thread(() -> {
            try {
                Model m = carregar(getContext());
                synchronized (this) {
                    pararServico();
                    texto.setLength(0); ultimoParcial = ""; fim = new CountDownLatch(1);
                    Recognizer r = new Recognizer(m, 16000.0f);
                    servico = new SpeechService(r, 16000.0f);
                    servico.startListening(ouvinte);
                }
                call.resolve();
            } catch (Throwable e) { call.reject("Não consegui abrir o microfone"); }
        }).start();
    }

    private final RecognitionListener ouvinte = new RecognitionListener() {
        @Override public void onPartialResult(String h) {
            ultimoParcial = campo(h, "partial");
            JSObject o = new JSObject(); o.put("texto", juntar(texto.toString(), ultimoParcial)); notifyListeners("parcial", o);
        }
        @Override public void onResult(String h) {
            String t = campo(h, "text");
            if (!t.isEmpty()) { if (texto.length() > 0) texto.append(' '); texto.append(t); }
            ultimoParcial = "";
            JSObject o = new JSObject(); o.put("texto", texto.toString()); notifyListeners("parcial", o);
        }
        @Override public void onFinalResult(String h) {
            String t = campo(h, "text");
            if (!t.isEmpty()) { if (texto.length() > 0) texto.append(' '); texto.append(t); ultimoParcial = ""; }
            if (fim != null) fim.countDown();
        }
        @Override public void onError(Exception e) { if (fim != null) fim.countDown(); }
        @Override public void onTimeout() { if (fim != null) fim.countDown(); }
    };
    private static String campo(String json, String nome) { try { return new JSONObject(json).optString(nome, "").trim(); } catch (Exception e) { return ""; } }
    private static String juntar(String a, String b) { return a.isEmpty() ? b : (b.isEmpty() ? a : a + " " + b); }

    /** Para de ouvir e devolve tudo o que foi entendido. */
    @PluginMethod
    public void parar(PluginCall call) {
        new Thread(() -> {
            CountDownLatch f;
            synchronized (this) {
                f = fim;
                if (servico != null) { try { servico.stop(); } catch (Exception ignored) { } }
            }
            try { if (f != null) f.await(1500, TimeUnit.MILLISECONDS); } catch (InterruptedException ignored) { }
            String t;
            synchronized (this) { t = juntar(texto.toString(), ultimoParcial).trim(); pararServico(); }
            JSObject o = new JSObject(); o.put("texto", t); call.resolve(o);
        }).start();
    }
    @PluginMethod
    public void cancelar(PluginCall call) { synchronized (this) { pararServico(); texto.setLength(0); } call.resolve(); }
    private void pararServico() { if (servico != null) { try { servico.stop(); } catch (Exception ignored) { } try { servico.shutdown(); } catch (Exception ignored) { } servico = null; } }

    @Override
    protected void handleOnDestroy() { synchronized (this) { pararServico(); } }
}
