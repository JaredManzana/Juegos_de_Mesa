package pe.jaredmanzana.relicspd;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/**
 * Los archivos del juego dentro de la app. Vienen con el APK y se ponen al día solos con la web.
 * lista.txt: en la primera línea la versión; en las demás, «sha256 ruta». Los archivos que cambian se guardan por su
 * huella y solo al final se cambia la lista: si el internet se corta a medias, sigue la versión anterior entera.
 * Sin nada de Android, para poder probarlo en la computadora (prueba/Prueba.java).
 */
class Almacen {
  interface Abridor { InputStream abre(String ruta) throws IOException; }
  interface Avance { void va(int porCiento); }

  private final File dir;
  private final Abridor fabrica;
  private final String base;
  private volatile Map<String, String> lista;
  private volatile String version;
  private final Map<String, String> deFabrica;

  Almacen(File dir, Abridor fabrica, String base) throws IOException {
    this.dir = dir; this.fabrica = fabrica; this.base = base;
    dir.mkdirs();
    String[] v = new String[1];
    deFabrica = lee(texto(fabrica.abre("lista.txt")), v);
    lista = deFabrica; version = v[0];
    File f = new File(dir, "lista.txt");
    if (f.isFile()) try {
      Map<String, String> m = lee(texto(new FileInputStream(f)), v);
      // si el APK trae algo más nuevo, vale lo del APK
      if (v[0].compareTo(version) > 0 && completa(m)) { lista = m; version = v[0]; }
    } catch (IOException e) { /* lista dañada: se usa la del APK */ }
  }

  String version() { return version; }

  static Map<String, String> lee(String t, String[] v) throws IOException {
    String[] l = t.split("\n");
    if (!l[0].trim().matches("[0-9]{8,20}")) throw new IOException("lista sin versión");
    v[0] = l[0].trim();
    Map<String, String> m = new LinkedHashMap<>();
    for (int i = 1; i < l.length; i++) {
      String x = l[i].trim();
      if (x.isEmpty()) continue;
      if (!x.matches("[0-9a-f]{64} .+") || x.contains("..") && !x.substring(65).matches("\\.\\./comun/[A-Za-z0-9_/.-]+") || x.substring(65).startsWith("/")) throw new IOException("lista rara");
      m.put(x.substring(65), x.substring(0, 64));
    }
    if (!m.containsKey("index.html")) throw new IOException("lista vacía");
    return m;
  }

  private boolean esta(String ruta, String sha) { return sha.equals(deFabrica.get(ruta)) || new File(dir, sha).isFile(); }
  private boolean completa(Map<String, String> m) { for (Map.Entry<String, String> e : m.entrySet()) if (!esta(e.getKey(), e.getValue())) return false; return true; }

  /** El archivo que toca en la versión de ahora, o null si no es del juego. */
  InputStream abre(String ruta) throws IOException {
    String sha = lista.get(ruta);
    if (sha == null) return null;
    File f = new File(dir, sha);
    return f.isFile() ? new FileInputStream(f) : fabrica.abre(ruta);
  }

  /** Mira la web y baja lo que cambió. Devuelve true si ahora hay una versión distinta. */
  synchronized boolean actualiza(Avance a) throws IOException {
    String t = new String(baja("lista.txt?t=" + System.currentTimeMillis(), 4000), StandardCharsets.UTF_8);
    String[] v = new String[1];
    Map<String, String> nueva = lee(t, v);
    if (v[0].equals(version) || v[0].compareTo(version) < 0) return false;
    List<Map.Entry<String, String>> faltan = new ArrayList<>();
    Set<String> ya = new HashSet<>();
    for (Map.Entry<String, String> e : nueva.entrySet()) if (!esta(e.getKey(), e.getValue()) && ya.add(e.getValue())) faltan.add(e);
    int n = 0;
    for (Map.Entry<String, String> e : faltan) {
      if (a != null) a.va(n++ * 100 / faltan.size());
      byte[] b = null;
      for (int i = 0; i < 3 && b == null; i++) try {
        byte[] x = baja(codifica(e.getKey()) + "?v=" + e.getValue().substring(0, 8), 8000);
        if (huella(x).equals(e.getValue())) b = x;
      } catch (IOException x) { if (i == 2) throw x; }
      if (b == null) throw new IOException("no coincide " + e.getKey());
      escribe(new File(dir, e.getValue()), b);
    }
    escribe(new File(dir, "lista.txt"), t.getBytes(StandardCharsets.UTF_8));
    lista = nueva; version = v[0];
    // lo que ya no usa nadie, fuera (solo archivos con nombre de huella, que son los que puso esta clase)
    File[] hay = dir.listFiles();
    if (hay != null) for (File f : hay) if (f.getName().matches("[0-9a-f]{64}") && !nueva.containsValue(f.getName())) f.delete();
    return true;
  }

  private void escribe(File f, byte[] b) throws IOException {
    File t = new File(dir, "a-medias");
    try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); o.getFD().sync(); }
    if (f.exists() && !f.delete() || !t.renameTo(f)) throw new IOException("no se pudo guardar");
  }

  static String codifica(String ruta) throws IOException {
    StringBuilder s = new StringBuilder();
    for (byte b : ruta.getBytes(StandardCharsets.UTF_8)) { char c = (char) (b & 255); if (c < 128 && (Character.isLetterOrDigit(c) || "/._-~".indexOf(c) >= 0)) s.append(c); else s.append(String.format("%%%02X", b & 255)); }
    return s.toString();
  }

  private byte[] baja(String ruta, int espera) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(base + ruta).openConnection();
    try {
      c.setConnectTimeout(espera); c.setReadTimeout(espera * 2); c.setUseCaches(false); c.setRequestProperty("User-Agent", "RelicsApp");
      if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
      return bytes(c.getInputStream());
    } finally { c.disconnect(); }
  }

  static byte[] bytes(InputStream in) throws IOException {
    try (InputStream i = in; ByteArrayOutputStream b = new ByteArrayOutputStream()) { byte[] q = new byte[16384]; int n; while ((n = i.read(q)) > 0) b.write(q, 0, n); return b.toByteArray(); }
  }
  static String texto(InputStream in) throws IOException { return new String(bytes(in), StandardCharsets.UTF_8); }
  static String huella(byte[] b) throws IOException {
    try { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
  }
}
