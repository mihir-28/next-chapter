package com.afterthought.nextchapter;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;

import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private static final int BARS = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // No white flash before the first screen is drawn.
        getBridge().getWebView().setBackgroundColor(ContextCompat.getColor(this, R.color.window));
        drawBehindBars();
    }

    /**
     * The page fills the whole screen, and is told how much the phone's bars cover through
     * --safe-area-inset-top and -bottom. Capacitor only does this for new versions of WebView.
     */
    private void drawBehindBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            getWindow().setNavigationBarContrastEnforced(false);
        }

        View window = getWindow().getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(window, (view, insets) -> {
            Insets bars = insets.getInsets(BARS);
            boolean typing = insets.isVisible(WindowInsetsCompat.Type.ime());
            int bottom = typing ? 0 : bars.bottom;
            // The page ends above the keyboard.
            view.setPadding(bars.left, 0, bars.right, typing ? insets.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0);
            tellPage(bars.top, bottom);
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(BARS, Insets.of(0, bars.top, 0, bottom))
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                .setVisible(WindowInsetsCompat.Type.ime(), false)
                .build();
        });
        // A page that loads again has to be told again.
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) {
                ViewCompat.requestApplyInsets(window);
            }
        });
    }

    private void tellPage(int top, int bottom) {
        float density = getResources().getDisplayMetrics().density;
        getBridge().getWebView().evaluateJavascript(String.format(Locale.US,
            "document.documentElement.style.setProperty('--safe-area-inset-top','%.1fpx');document.documentElement.style.setProperty('--safe-area-inset-bottom','%.1fpx')",
            top / density, bottom / density), null);
    }
}
