package com.dashboardai.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;

import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

public class MainActivity extends BridgeActivity {
    public static volatile boolean isInForeground = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(OptimusVoicePlugin.class);
        registerPlugin(WidgetBridgePlugin.class);
        registerPlugin(MediaBridgePlugin.class);
        super.onCreate(savedInstanceState);
        handleWidgetIntent(getIntent());
        setupWebViewAudioPermission();
    }

    @Override
    protected void onResume() {
        super.onResume();
        isInForeground = true;
    }

    @Override
    protected void onPause() {
        isInForeground = false;
        super.onPause();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWidgetIntent(intent);
    }

    private void handleWidgetIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra("widget_action");
        if (action == null || action.isEmpty()) return;

        if ("wake_optimus".equals(action)) {
            String wakeCmd = intent.getStringExtra("wake_command");
            if (wakeCmd == null) wakeCmd = "";
            intent.removeExtra("widget_action");
            intent.removeExtra("wake_command");
            boolean dispatched = OptimusVoicePlugin.dispatchWakeEvent(wakeCmd);
            if (!dispatched) {
                SharedPreferences prefs = getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
                prefs.edit()
                        .putString(WidgetBridgePlugin.KEY_PENDING_ACTION, "wake_optimus")
                        .putString(OptimusVoicePlugin.KEY_PENDING_WAKE_CMD, wakeCmd)
                        .apply();
            }
            return;
        }

        SharedPreferences prefs = getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(WidgetBridgePlugin.KEY_PENDING_ACTION, action).apply();
        intent.removeExtra("widget_action");
        if (this.bridge != null && this.bridge.getWebView() != null) {
            final String safeAction = action.replaceAll("[^a-zA-Z0-9_]", "");
            this.bridge.getWebView().post(() ->
                this.bridge.getWebView().evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('optimus-widget-action', { detail: '" + safeAction + "' }));",
                    null
                )
            );
        }
    }

    private void setupWebViewAudioPermission() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        WebChromeClient existing = new BridgeWebChromeClient(this.bridge) {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean needsAudio = false;
                    for (String res : request.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                            needsAudio = true;
                            break;
                        }
                    }
                    if (needsAudio && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(request.getResources());
                    } else {
                        super.onPermissionRequest(request);
                    }
                });
            }
        };
        this.bridge.getWebView().setWebChromeClient(existing);
    }
}
