package fr.laporte.game;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;

import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String SERVER_HOST = "doorproject.onrender.com";
    private static final String APP_PATH = "/__laporte_android__/";
    private static final String ENTRY_PATH = APP_PATH + "index.html";
    private static final String CSP = "default-src 'self'; script-src 'self'; style-src 'self'; "
            + "img-src 'self' data:; connect-src 'self' wss://" + SERVER_HOST + "; "
            + "object-src 'none'; base-uri 'none'; frame-src 'none'";

    private WebView webView;

    @Override
    @SuppressWarnings("SetJavaScriptEnabled")
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
                .setDomain(SERVER_HOST)
                .addPathHandler(APP_PATH, new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(245, 241, 231));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                return !isServer(url) || !ENTRY_PATH.equals(url.getPath());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String path = url.getPath();
                if (isServer(url) && path != null) {
                    if (path.startsWith(APP_PATH)) {
                        WebResourceResponse response = assets.shouldInterceptRequest(url);
                        if (response != null) {
                            if (ENTRY_PATH.equals(path)) {
                                response.setResponseHeaders(Collections.singletonMap("Content-Security-Policy", CSP));
                            }
                            return response;
                        }
                    }
                    // The WebView shares the HTTPS origin with the API. Only the game
                    // endpoints go to the server; the application code is bundled.
                    if (!request.isForMainFrame() && (
                            path.equals("/health") || path.equals("/guests") ||
                            path.equals("/rooms/leave") || path.equals("/socket.io/"))) {
                        return null;
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", null, null);
            }
        });
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            webView.setOnApplyWindowInsetsListener((view, insets) -> {
                var padding = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(padding.left, padding.top, padding.right, padding.bottom);
                return insets;
            });
        }
        setContentView(webView);
        webView.loadUrl("https://" + SERVER_HOST + ENTRY_PATH);
    }

    private static boolean isServer(Uri url) {
        return "https".equals(url.getScheme()) && SERVER_HOST.equals(url.getHost())
                && (url.getPort() == -1 || url.getPort() == 443);
    }

    @Override
    protected void onDestroy() {
        webView.destroy();
        super.onDestroy();
    }
}
