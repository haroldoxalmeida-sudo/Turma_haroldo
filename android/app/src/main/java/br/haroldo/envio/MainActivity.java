package br.haroldo.envio;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import androidx.core.content.FileProvider;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;

public class MainActivity extends Activity {
  private WebView web;
  private static final String URL = "https://haroldoxalmeida-sudo.github.io/Turma_haroldo/envio/?app=1";

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setCacheMode(WebSettings.LOAD_NO_CACHE);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("haroldoxalmeida-sudo.github.io".equals(u.getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) {}
        return true;
      }
    });
    web.addJavascriptInterface(new Ponte(), "AndroidApp");
    setContentView(web);
    web.loadUrl(URL);
  }

  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

  class Ponte {
    @JavascriptInterface public String enviar(String json) {
      try {
        JSONArray arr = new JSONArray(json);
        File dir = new File(getCacheDir(), "pdfs");
        dir.mkdirs();
        for (File f : dir.listFiles()) f.delete();
        ArrayList<Uri> uris = new ArrayList<>();
        for (int i = 0; i < arr.length(); i++) {
          JSONObject o = arr.getJSONObject(i);
          String nome = o.getString("nome").replaceAll("[\\\\/:*?\"<>|]", "_");
          File f = new File(dir, nome);
          try (FileOutputStream out = new FileOutputStream(f)) { out.write(Base64.decode(o.getString("b64"), Base64.DEFAULT)); }
          uris.add(FileProvider.getUriForFile(MainActivity.this, "br.haroldo.envio.arquivos", f));
        }
        final Intent it;
        if (uris.size() == 1) { it = new Intent(Intent.ACTION_SEND); it.putExtra(Intent.EXTRA_STREAM, uris.get(0)); }
        else { it = new Intent(Intent.ACTION_SEND_MULTIPLE); it.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris); }
        it.setType("application/pdf");
        it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        runOnUiThread(() -> startActivity(Intent.createChooser(it, "Enviar PDF para…")));
        return "ok";
      } catch (Exception e) { return "erro: " + e.getMessage(); }
    }
  }
}
