package com.dashboardai.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class CalendarWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String header = prefs.getString("cal_header", "Kalender");
        String l1 = prefs.getString("cal_line1", "Keine Termine geplant");
        String l2 = prefs.getString("cal_line2", "");
        String l3 = prefs.getString("cal_line3", "");

        Date now = new Date();
        String dayNum = new SimpleDateFormat("d", Locale.GERMAN).format(now);
        String dayMonth = new SimpleDateFormat("MMM", Locale.GERMAN).format(now);
        boolean isEmpty = l1 == null || l1.trim().isEmpty() || l1.toLowerCase(Locale.GERMAN).contains("keine termine");

        boolean crystal = "crystal".equals(prefs.getString("glass_theme", "oled"));
        boolean floating = prefs.getBoolean("widget_floating", true);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.calendar_widget);
        views.setInt(R.id.cal_widget_root, "setBackgroundResource", floating ? R.drawable.widget_bg_transparent : (crystal ? R.drawable.optimus_widget_bg_crystal : R.drawable.optimus_widget_bg));
        views.setInt(R.id.cal_date_tile, "setBackgroundResource", crystal ? R.drawable.widget_art_bg_crystal : R.drawable.widget_art_bg);
        views.setTextViewText(R.id.cal_widget_header, header);
        views.setTextViewText(R.id.cal_widget_day_num, dayNum);
        views.setTextViewText(R.id.cal_widget_day_month, dayMonth);
        views.setTextViewText(R.id.cal_widget_line1, l1);
        views.setViewVisibility(R.id.cal_widget_empty_hint, isEmpty ? View.VISIBLE : View.GONE);
        views.setTextViewText(R.id.cal_widget_line2, l2);
        views.setViewVisibility(R.id.cal_widget_row2, l2.isEmpty() ? View.GONE : View.VISIBLE);
        views.setTextViewText(R.id.cal_widget_line3, l3);
        views.setViewVisibility(R.id.cal_widget_row3, l3.isEmpty() ? View.GONE : View.VISIBLE);

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.putExtra("widget_action", "open_calendar");
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                500 + widgetId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        views.setOnClickPendingIntent(R.id.cal_widget_root, pendingIntent);
        manager.updateAppWidget(widgetId, views);
    }
}
