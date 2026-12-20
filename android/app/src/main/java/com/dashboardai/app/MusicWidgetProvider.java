package com.dashboardai.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class MusicWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String title = prefs.getString("music_title", "Kein Titel aktiv");
        String artist = prefs.getString("music_artist", "Tippen zum Öffnen");
        boolean playing = prefs.getBoolean("music_playing", false);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.music_widget);
        views.setTextViewText(R.id.music_widget_title, title);
        views.setTextViewText(R.id.music_widget_artist, artist);
        views.setTextViewText(R.id.music_widget_play_btn, playing ? "⏸" : "▶");

        views.setOnClickPendingIntent(R.id.music_widget_root, createActionIntent(context, 200 + widgetId, "open_music"));
        views.setOnClickPendingIntent(R.id.music_widget_play_btn, createActionIntent(context, 300 + widgetId, "music_toggle"));
        views.setOnClickPendingIntent(R.id.music_widget_next_btn, createActionIntent(context, 400 + widgetId, "music_next"));

        manager.updateAppWidget(widgetId, views);
    }

    private static PendingIntent createActionIntent(Context context, int reqCode, String action) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.putExtra("widget_action", action);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(
                context,
                reqCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }
}
