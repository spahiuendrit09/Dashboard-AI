package com.dashboardai.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class MarketWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String value = prefs.getString("market_value", "–");
        String change = prefs.getString("market_change", "+0,0 %");
        boolean up = prefs.getBoolean("market_up", true);
        String tickers = prefs.getString("market_tickers", "Noch keine Positionen");

        boolean crystal = "crystal".equals(prefs.getString("glass_theme", "oled"));
        boolean floating = prefs.getBoolean("widget_floating", true);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.market_widget);
        views.setInt(R.id.market_widget_root, "setBackgroundResource", floating ? R.drawable.widget_bg_transparent : (crystal ? R.drawable.optimus_widget_bg_crystal : R.drawable.optimus_widget_bg));
        views.setTextViewText(R.id.market_widget_value, value);
        views.setTextViewText(R.id.market_widget_change, change);
        views.setTextColor(R.id.market_widget_change, up ? 0xFF4ADE80 : 0xFFFB7185);
        views.setInt(
                R.id.market_widget_change,
                "setBackgroundResource",
                up ? R.drawable.widget_change_up : R.drawable.widget_change_down
        );
        views.setTextViewText(R.id.market_widget_tickers, tickers);

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.putExtra("widget_action", "open_markets");
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                600 + widgetId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        views.setOnClickPendingIntent(R.id.market_widget_root, pendingIntent);
        manager.updateAppWidget(widgetId, views);
    }
}
