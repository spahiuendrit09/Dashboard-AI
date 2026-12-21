package com.dashboardai.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

public class WidgetActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra("widget_action");
        if (action == null || action.isEmpty()) return;

        // Try executing directly in running WebView without flashing/opening the app
        boolean handled = MediaBridgePlugin.dispatchMediaAction(action, -1);
        if (handled) return;

        // App process is not loaded in memory: store pending action and launch MainActivity
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(WidgetBridgePlugin.KEY_PENDING_ACTION, action).apply();

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.putExtra("widget_action", action);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        context.startActivity(openIntent);
    }
}
