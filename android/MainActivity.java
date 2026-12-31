package app.daymark.preview;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.*;
import java.util.*;

/** Offline preview. All pages and subresources come from the bundled Astro build. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final int OPEN = 1, SAVE = 2;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private byte[] saving;

    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && "appassets.androidplatform.net".equals(uri.getEncodedAuthority());
    }

    private static String mime(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "js": case "mjs": return "text/javascript";
            case "woff2": return "font/woff2";
            case "svg": return "image/svg+xml";
            case "json": return "application/json";
            case "webp": return "image/webp";
            case "vtt": return "text/vtt";
            default:
                String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                return type == null ? "application/octet-stream" : type;
        }
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private final class LocalSite extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!local(url) || !"GET".equals(request.getMethod())) return missing();
            String path = url.getPath();
            if (path == null || !path.startsWith("/") || Arrays.asList(path.split("/")).contains("..") || path.contains("\\") || path.indexOf(0) >= 0)
                return missing();
            if (path.endsWith("/")) path += "index.html";
            try {
                InputStream body = getAssets().open("site" + path);
                String type = mime(path);
                WebResourceResponse answer = new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, body);
                if (type.equals("text/html")) answer.setResponseHeaders(Collections.singletonMap("Content-Security-Policy",
                    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
                    + "img-src 'self' data: blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-src 'none'"));
                return answer;
            } catch (IOException missingAsset) { return missing(); }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (local(uri) && "/downloads/".equals(uri.getPath())) {
                notice("Daymark is installed. Open the website in your browser for other builds.");
                return true;
            }
            if (local(uri)) return false;
            if (request.isForMainFrame() && request.hasGesture() && uri.getHost() != null
                    && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
                catch (ActivityNotFoundException e) { notice("Open this link in a browser."); }
            }
            return true;
        }
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff141318);
        frame.addView(web);
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        web.setWebViewClient(new LocalSite());
        web.setWebChromeClient(new Picker());
        web.setDownloadListener(this::export);
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(ORIGIN + "/dashboard/");
    }

    @Override protected void onSaveInstanceState(Bundle out) { web.saveState(out); super.onSaveInstanceState(out); }
    @Override protected void onDestroy() {
        if (picking != null) picking.onReceiveValue(null);
        if (web.getParent() instanceof FrameLayout) ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
    @Override public void onBackPressed() { back(); }
    private void back() {
        web.evaluateJavascript("(() => { const dialog = document.querySelector('dialog[open]');"
            + "if (document.querySelector('#popover:not([hidden])')) document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));"
            + "else if (dialog) dialog.dispatchEvent(new Event('cancel',{cancelable:true}));"
            + "else if (document.querySelector('#sidebar[data-open]')) document.querySelector('#sidebar [data-action=menu]').click();"
            + "else return false; return true; })()", handled -> {
                if ("true".equals(handled)) return;
                if (web.canGoBack()) web.goBack(); else finish();
            });
    }

    private void notice(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }

    private final class Picker extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> response, FileChooserParams params) {
            if (picking != null) picking.onReceiveValue(null);
            picking = response;
            Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(open, OPEN); }
            catch (ActivityNotFoundException e) { response.onReceiveValue(null); picking = null; notice("No file picker is available."); }
            return true;
        }
    }

    // A blob URL lives inside WebView. Pass its bytes through a one-use message port
    // scoped to our local origin. The user picks the destination with Android's Save dialog.
    private void export(String url, String agent, String disposition, String type, long length) {
        if (saving != null || !url.startsWith("blob:" + ORIGIN + "/")) { notice("This file cannot be exported here."); return; }
        WebMessagePort[] pair = web.createWebMessageChannel();
        pair[0].setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage msg) {
                port.close();
                String data = msg.getData();
                if (data == null || data.isEmpty() || saving != null) { notice("Could not export this file."); return; }
                String name = URLUtil.guessFileName(url, disposition, type);
                if ("application/json".equals(type)) name = "daymark.json";
                if ("application/zip".equals(type)) name = "daymark.zip";
                try {
                    saving = Base64.decode(data, Base64.DEFAULT);
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(type == null ? "application/octet-stream" : type).putExtra(Intent.EXTRA_TITLE, name), SAVE);
                } catch (IllegalArgumentException | ActivityNotFoundException e) { saving = null; notice("No destination is available."); }
            }
        });
        web.evaluateJavascript("window.addEventListener('message',async e=>{const p=e.ports[0];"
            + "try{const blob=await (await fetch(e.data)).blob();if(blob.size>25*1024*1024)throw Error();"
            + "const r=new FileReader();r.onload=()=>p.postMessage(r.result.split(',')[1]);"
            + "r.onerror=()=>p.postMessage('');r.readAsDataURL(blob)}catch{p.postMessage('')}},{once:true})",
            ignored -> web.postWebMessage(new WebMessage(url, new WebMessagePort[]{pair[1]}), Uri.parse(ORIGIN)));
    }

    @Override protected void onActivityResult(int request, int result, Intent intent) {
        super.onActivityResult(request, result, intent);
        if (request == OPEN && picking != null) {
            List<Uri> selected = new ArrayList<>();
            if (result == RESULT_OK && intent != null) {
                if (intent.getClipData() != null) {
                    for (int i = 0; i < intent.getClipData().getItemCount(); i++) selected.add(intent.getClipData().getItemAt(i).getUri());
                } else selected.add(intent.getData());
            }
            selected.removeIf(uri -> uri == null || !"content".equals(uri.getScheme()));
            picking.onReceiveValue(selected.isEmpty() ? null : selected.toArray(new Uri[0]));
            picking = null;
        } else if (request == SAVE && saving != null) {
            byte[] data = saving;
            saving = null;
            if (result != RESULT_OK || intent == null || intent.getData() == null || !"content".equals(intent.getData().getScheme())) return;
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(intent.getData(), "wt")) {
                    if (out == null) throw new IOException();
                    out.write(data);
                } catch (IOException | SecurityException e) { runOnUiThread(() -> notice("Could not save this file.")); }
            }).start();
        }
    }
}
