package com.dashboardai.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class OptimusWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        boolean crystal = "crystal".equals(prefs.getString("glass_theme", "oled"));
        boolean floating = prefs.getBoolean("widget_floating", true);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.optimus_widget);
        views.setInt(R.id.optimus_widget_root, "setBackgroundResource", floating ? R.drawable.widget_bg_transparent : (crystal ? R.drawable.optimus_widget_bg_crystal : R.drawable.optimus_widget_bg));
        views.setInt(R.id.optimus_art_tile, "setBackgroundResource", crystal ? R.drawable.widget_art_bg_crystal : R.drawable.widget_art_bg);
        views.setInt(R.id.optimus_widget_action, "setBackgroundResource", crystal ? R.drawable.optimus_widget_btn_crystal : R.drawable.optimus_widget_btn);
        views.setTextViewText(R.id.optimus_widget_sub, prefs.getString("optimus_sub", "Dashboard · Kalender · Fokus"));

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.putExtra("widget_action", "open_optimus");
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                100 + widgetId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        views.setOnClickPendingIntent(R.id.optimus_widget_root, pendingIntent);
        views.setOnClickPendingIntent(R.id.optimus_widget_action, pendingIntent);

        manager.updateAppWidget(widgetId, views);
    }
}
