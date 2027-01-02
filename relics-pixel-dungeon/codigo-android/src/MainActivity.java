package pe.jaredmanzana.relicspd;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Relics Pixel Dungeon a pantalla completa. Los archivos salen del celular (Almacen), así que contra bots se juega sin internet. */
public class MainActivity extends Activity {
  static final String SERVIDOR = "jaredmanzana.github.io", CARPETA = "/Juegos_de_Mesa/relics-pixel-dungeon/", COMUN = "/Juegos_de_Mesa/comun/";
  static final String INICIO = "https://" + SERVIDOR + CARPETA;
  private final Handler hilo = new Handler(Looper.getMainLooper());
  private WebView web;
  private FrameLayout raiz, entrada;
  private TextView estado;
  private Almacen almacen;
  private SharedPreferences ajustes;
  private long desde;
  private boolean lista, quitada;

  @SuppressLint("SetJavaScriptEnabled")
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    ajustes = getSharedPreferences("ajustes", MODE_PRIVATE);
    gira(ajustes.getString("orientacion", "auto"));
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (android.os.Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    try { almacen = new Almacen(new java.io.File(getFilesDir(), "web"), r -> getAssets().open("web/" + r.replace("../comun/", "comun/")), INICIO); }
    catch (IOException e) { almacen = null; }

    raiz = new FrameLayout(this); raiz.setBackgroundColor(Color.BLACK);
    web = new WebView(this); web.setBackgroundColor(Color.BLACK);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(true); s.setBuiltInZoomControls(true); s.setDisplayZoomControls(false);   // el zoom lo decide la página: en menús y textos sí, sobre el tablero no
    // el modo oscuro del celular no debe tocar los colores del juego
    if (android.os.Build.VERSION.SDK_INT >= 29) { raiz.setForceDarkAllowed(false); web.setForceDarkAllowed(false); s.setForceDark(WebSettings.FORCE_DARK_OFF); }
    if (android.os.Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
    web.addJavascriptInterface(new Puente(), "RelicsApp");
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setWebChromeClient(new WebChromeClient() { @Override public boolean onJsBeforeUnload(WebView v, String u, String m, JsResult r) { r.confirm(); return true; } });
    web.setDownloadListener((url, agente, disposicion, tipo, largo) -> fuera(Uri.parse(url)));
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (SERVIDOR.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(CARPETA) && !u.getPath().startsWith(CARPETA + "descarga/")) return false;
        fuera(u); return true;   // WhatsApp, la comunidad y lo demás se abren en su sitio
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return sirve(r); }
      // si Android cierra la página por falta de memoria, se vuelve a abrir en vez de cerrarse la app
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    raiz.addView(web, new FrameLayout.LayoutParams(-1, -1));
    ponEntrada();
    setContentView(raiz);
    // a pantalla completa Android no encoge la página al salir el teclado: se hace a mano
    raiz.getViewTreeObserver().addOnGlobalLayoutListener(() -> {
      Rect r = new Rect(); raiz.getWindowVisibleDisplayFrame(r); int alto = raiz.getRootView().getHeight(), t = alto - r.bottom; t = t > alto * .18 ? t : 0;
      FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) web.getLayoutParams(); if (p.bottomMargin != t) { p.bottomMargin = t; web.setLayoutParams(p); if (t == 0) completa(); }
    });
    completa();
    alDia(() -> web.loadUrl(INICIO));
  }

  /* ----- entrada: el logo sale de la oscuridad y se desvanece cuando el juego está listo ----- */
  private void ponEntrada() {
    entrada = new FrameLayout(this); entrada.setBackgroundColor(Color.BLACK); entrada.setClickable(true);
    ImageView l = new ImageView(this); l.setImageResource(R.drawable.logo); l.setScaleType(ImageView.ScaleType.FIT_CENTER); l.setAlpha(0f); l.setScaleX(.96f); l.setScaleY(.96f);
    float d = getResources().getDisplayMetrics().density; int ancho = (int) Math.min(300 * d, Math.min(getResources().getDisplayMetrics().widthPixels, getResources().getDisplayMetrics().heightPixels) * .72);
    entrada.addView(l, new FrameLayout.LayoutParams(ancho, ancho * 459 / 1100, Gravity.CENTER));
    estado = new TextView(this); estado.setTextColor(0xFF9A8F86); estado.setTextSize(14); estado.setGravity(Gravity.CENTER);
    FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM); p.bottomMargin = (int) (36 * d); entrada.addView(estado, p);
    raiz.addView(entrada, new FrameLayout.LayoutParams(-1, -1));
    l.animate().alpha(1f).scaleX(1f).scaleY(1f).setStartDelay(250).setDuration(1100).start();
    desde = SystemClock.uptimeMillis();
    hilo.postDelayed(() -> { lista = true; quita(); }, 60000);   // por si algo falla: nunca se queda en negro
  }
  private void quita() {
    if (quitada || !lista) return;
    long falta = 2700 - (SystemClock.uptimeMillis() - desde);
    if (falta > 0) { hilo.postDelayed(this::quita, falta); return; }
    quitada = true; estado.setText("");
    entrada.getChildAt(0).animate().alpha(0f).setStartDelay(0).setDuration(650).withEndAction(() -> entrada.animate().alpha(0f).setDuration(450).withEndAction(() -> raiz.removeView(entrada)).start()).start();
  }

  /** Busca una versión nueva y después sigue. Sin internet, o si tarda, sigue con la que hay. */
  private void alDia(Runnable luego) {
    new Thread(() -> {
      if (almacen != null && hayRed()) try { almacen.actualiza(n -> dice("Actualizando el juego… " + n + " %")); } catch (Exception e) { /* se juega con la versión que hay */ }
      dice(""); hilo.post(luego);
    }).start();
  }
  private void dice(String t) { hilo.post(() -> estado.setText(t)); }

  boolean hayRed() {
    try { android.net.ConnectivityManager c = getSystemService(android.net.ConnectivityManager.class); android.net.NetworkCapabilities n = c.getNetworkCapabilities(c.getActiveNetwork()); return n != null && n.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET); } catch (Exception e) { return false; }
  }

  /* ----- los archivos del juego salen del celular ----- */
  private WebResourceResponse sirve(WebResourceRequest r) {
    Uri u = r.getUrl(); String p = u.getPath(), ruta;
    if (almacen == null || !SERVIDOR.equals(u.getHost()) || p == null || !"GET".equals(r.getMethod())) return null;
    if (p.startsWith(CARPETA)) { ruta = p.substring(CARPETA.length()); if (ruta.isEmpty()) ruta = "index.html"; if (ruta.equals("version.json")) return null; }
    else if (p.startsWith(COMUN)) { if (hayRed()) return null; ruta = "../comun/" + p.substring(COMUN.length()); }
    else return null;
    try {
      InputStream in = almacen.abre(ruta); if (in == null) return null;
      String tipo = tipo(ruta), rango = null; for (Map.Entry<String, String> h : r.getRequestHeaders().entrySet()) if ("range".equalsIgnoreCase(h.getKey())) rango = h.getValue();
      Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); h.put("Access-Control-Allow-Origin", "*");
      WebResourceResponse q = new WebResourceResponse(tipo, tipo.startsWith("text/") || tipo.endsWith("json") ? "utf-8" : null, null);
      if (tipo.startsWith("audio/")) {   // la música pide trozos: sin esto no se repite al acabar
        byte[] b = Almacen.bytes(in); int a = 0, z = b.length - 1;
        if (rango != null && rango.matches("bytes=[0-9]+-[0-9]*")) { String[] k = rango.substring(6).split("-"); a = Math.min(z, Integer.parseInt(k[0])); if (k.length > 1) z = Math.min(z, Integer.parseInt(k[1])); h.put("Content-Range", "bytes " + a + "-" + z + "/" + b.length); q.setStatusCodeAndReasonPhrase(206, "Partial Content"); }
        h.put("Accept-Ranges", "bytes"); h.put("Content-Length", String.valueOf(z - a + 1)); in = new ByteArrayInputStream(b, a, z - a + 1);
      }
      q.setData(in); q.setResponseHeaders(h); return q;
    } catch (Exception e) { return null; }
  }
  private static String tipo(String r) {
    switch (r.substring(r.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
      case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css"; case "json": return "application/json"; case "png": return "image/png"; case "webp": return "image/webp"; case "svg": return "image/svg+xml";
      case "mp3": return "audio/mpeg"; case "ogg": return "audio/ogg"; case "ttf": return "font/ttf"; case "otf": return "font/otf"; case "woff2": return "font/woff2"; case "woff": return "font/woff"; case "xml": return "text/xml"; default: return "application/octet-stream";
    }
  }

  /* ----- pantalla ----- */
  private void gira(String o) { setRequestedOrientation("v".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : "h".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_FULL_USER); }
  @SuppressWarnings("deprecation") private void completa() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) completa(); }
  private void fuera(Uri u) { try { if ("https".equals(u.getScheme()) || "whatsapp".equals(u.getScheme())) startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { } }
  @Override protected void onStop() { super.onStop(); web.onPause(); }
  @Override protected void onStart() { super.onStart(); if (web != null) web.onResume(); }
  @Override protected void onDestroy() { hilo.removeCallbacksAndMessages(null); raiz.removeAllViews(); web.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() { web.evaluateJavascript("window.Atras?Atras():0", r -> { if (!"1".equals(r)) moveTaskToBack(true); }); }

  class Puente {
    @JavascriptInterface public int version() { return BuildInfo.VERSION; }
    @JavascriptInterface public void listo() { hilo.post(() -> { lista = true; quita(); }); }
    @JavascriptInterface public String orientacion() { return ajustes.getString("orientacion", "auto"); }
    @JavascriptInterface public void ponOrientacion(String o) { if (!"v".equals(o) && !"h".equals(o)) o = "auto"; ajustes.edit().putString("orientacion", o).apply(); final String q = o; hilo.post(() -> gira(q)); }
    /** La web avisó de una versión nueva con el juego abierto: se baja y se vuelve a abrir. */
    @JavascriptInterface public void actualizar() { hilo.post(() -> { quitada = lista = false; raiz.removeView(entrada); ponEntrada(); alDia(() -> web.reload()); }); }
  }
}
