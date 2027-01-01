package com.afterthought.nextchapter;

import android.os.Bundle;

import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // No white flash before the first screen is drawn.
        getBridge().getWebView().setBackgroundColor(ContextCompat.getColor(this, R.color.window));
    }
}
