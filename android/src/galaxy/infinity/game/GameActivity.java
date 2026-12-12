package galaxy.infinity.game;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.WindowInsets;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.regex.Pattern;

/** Offline host for the unmodified desktop game. The WebView owns ship saves. */
public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String GAME = ORIGIN + "/assets/game.html";
    private static final int OPEN_FLIGHT = 10;
    private static final int SAVE_FLIGHT = 11;
    private static final String PENDING_EXPORT = "pending-flight-export";
    private static final Pattern CODE = Pattern.compile(
        "IG1-H-[0-3]-[DMO]|IG1-V-[0-2]-[0-2]-(?:0|[1-9][0-9]?)-[0-7]"
        + "|IG2-E-(?:0|[1-9A-Z][0-9A-Z]{0,2})(?:-(?:0|[1-9A-Z][0-9A-Z]{0,2})){8}"
        + "|IG3-[TG]-[0-2]-[0-2]-[0-3]-[0-9A-Z]-[0-9A-Z]-[0-9A-Z]"
        + "|IG4-I-[0-2]-[0-2]-[0-8]-[0-2]-[01]");

    // The existing Save button synchronously creates and clicks a short-lived blob link.
    // Only its trusted button activation, current flight code and exact filename can export.
    private static final String EXPORT_HOOK =
        "(function(){"
        + "window.addEventListener('message',function receive(event){"
        + "if(event.data!=='infinity-galaxy-flight-port'||event.ports.length!==1)return;"
        + "window.removeEventListener('message',receive);"
        + "const port=event.ports[0];let armed=null;"
        + "document.addEventListener('click',function(e){"
        + "if(!(e.target instanceof Element))return;"
        + "const button=e.target.closest('button[data-flight-save]');"
        + "if(button&&e.isTrusted&&!button.disabled){"
        + "const box=button.closest('.galaxy-saves');"
        + "armed=box?.querySelector('[data-flight-code]')?.textContent??null;"
        + "setTimeout(()=>{armed=null},0);return;}"
        + "const a=e.target.closest('a[download]');"
        + "if(!a||!armed||a.download!=='Infinity-Galaxy-'+armed+'.txt'"
        + "||!a.href.startsWith('blob:'+location.origin+'/'))return;"
        + "e.preventDefault();port.postMessage(armed);armed=null;"
        + "},true);});})();";

    private WebView game;
    private WebMessagePort exportPort;
    private ValueCallback<Uri[]> openCallback;
    private String savingCode;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) {
            String pending = state.getString(PENDING_EXPORT);
            if (validCode(pending)) savingCode = pending;
        }
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(17, 26, 43));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets edges = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(17, 26, 43));
        root.addView(game, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        // Android's document picker provides the selected flight through a content URI.
        settings.setAllowContentAccess(true);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                if (request.isForMainFrame() && "GET".equals(request.getMethod())
                        && GAME.equals(request.getUrl().toString())) {
                    try {
                        InputStream stream = getAssets().open("game.html", AssetManager.ACCESS_STREAMING);
                        return new WebResourceResponse("text/html", "UTF-8", 200, "OK",
                            Collections.singletonMap("Cache-Control", "no-store"), stream);
                    } catch (IOException missing) {
                        return emptyResponse(404, "Missing game");
                    }
                }
                return emptyResponse(403, "Blocked");
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true; // All in-game navigation and dialogs live in the initial document.
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (GAME.equals(url) && GAME.equals(view.getUrl()) && exportPort == null) {
                    attachExportPort(view);
                }
            }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                request.deny();
            }

            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (!GAME.equals(view.getUrl()) || openCallback != null || savingCode != null
                        || params.getMode() != FileChooserParams.MODE_OPEN) {
                    callback.onReceiveValue(null);
                    return true;
                }
                openCallback = callback;
                Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                open.addCategory(Intent.CATEGORY_OPENABLE);
                open.setType("*/*");
                open.putExtra(Intent.EXTRA_MIME_TYPES,
                    new String[]{"text/plain", "text/html", "application/octet-stream"});
                open.putExtra(Intent.EXTRA_LOCAL_ONLY, true);
                try {
                    startActivityForResult(open, OPEN_FLIGHT);
                } catch (ActivityNotFoundException unavailable) {
                    finishOpen(null);
                    showFileError();
                }
                return true;
            }
        });
        game.loadUrl(GAME);
    }

    private static WebResourceResponse emptyResponse(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason,
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private void attachExportPort(WebView view) {
        final WebMessagePort[] pair = view.createWebMessageChannel();
        exportPort = pair[0];
        exportPort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                if (port == exportPort && game == view && GAME.equals(view.getUrl())
                        && validCode(message.getData()) && openCallback == null && savingCode == null) {
                    createDocument(message.getData());
                }
            }
        });
        view.evaluateJavascript(EXPORT_HOOK, ignored -> {
            if (game == view && exportPort == pair[0] && GAME.equals(view.getUrl())) {
                view.postWebMessage(new WebMessage("infinity-galaxy-flight-port",
                    new WebMessagePort[]{pair[1]}), Uri.parse(ORIGIN));
            } else {
                pair[1].close();
            }
        });
    }

    private static boolean validCode(String code) {
        return code != null && code.length() <= 32 && CODE.matcher(code).matches();
    }

    private void createDocument(String code) {
        savingCode = code;
        Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        create.addCategory(Intent.CATEGORY_OPENABLE);
        create.setType("text/plain");
        create.putExtra(Intent.EXTRA_TITLE, "Infinity-Galaxy-" + code + ".txt");
        create.putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        try {
            startActivityForResult(create, SAVE_FLIGHT);
        } catch (ActivityNotFoundException unavailable) {
            savingCode = null;
            showFileError();
        }
    }

    private void finishOpen(Uri file) {
        ValueCallback<Uri[]> callback = openCallback;
        openCallback = null;
        if (callback != null) callback.onReceiveValue(file == null ? null : new Uri[]{file});
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent result) {
        super.onActivityResult(requestCode, resultCode, result);
        Uri file = resultCode == RESULT_OK && result != null ? result.getData() : null;
        if (file != null && (!"content".equals(file.getScheme()) || file.getAuthority() == null)) {
            file = null;
        }
        if (requestCode == OPEN_FLIGHT) {
            finishOpen(file);
        } else if (requestCode == SAVE_FLIGHT) {
            String code = savingCode;
            savingCode = null;
            if (file == null || !validCode(code)) return;
            try (OutputStream out = getContentResolver().openOutputStream(file, "wt")) {
                if (out == null) throw new IOException("No document stream");
                out.write((code + "\n").getBytes(StandardCharsets.US_ASCII));
            } catch (IOException | SecurityException unavailable) {
                showFileError();
            }
        }
    }

    private void showFileError() {
        Toast.makeText(this, "The flight file could not be opened.", Toast.LENGTH_LONG).show();
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        if (savingCode != null) state.putString(PENDING_EXPORT, savingCode);
    }

    @Override public void onBackPressed() {
        if (game == null) {
            super.onBackPressed();
            return;
        }
        String backAction = "(function(){"
            + "if(document.querySelector('dialog[open]'))return 'dialog';"
            + "const button=document.querySelector('[data-gulls-home]')"
            + "??document.querySelector('[data-desktop-pause]');"
            + "if(button){button.click();return 'handled';}return 'exit';})()";
        game.evaluateJavascript(backAction, action -> {
            if (game == null) return;
            if ("\"dialog\"".equals(action)) {
                game.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ESCAPE));
                game.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ESCAPE));
            } else if (!"\"handled\"".equals(action)) {
                super.onBackPressed();
            }
        });
    }

    @Override protected void onDestroy() {
        finishOpen(null);
        if (exportPort != null) {
            exportPort.close();
            exportPort = null;
        }
        if (game != null) {
            ((FrameLayout) game.getParent()).removeView(game);
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
