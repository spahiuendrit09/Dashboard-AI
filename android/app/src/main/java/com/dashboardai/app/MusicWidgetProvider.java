package com.dashboardai.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

public class MusicWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        updateWidget(context, appWidgetManager, appWidgetId);
    }

    static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String title = prefs.getString("music_title", "Kein Titel aktiv");
        String artist = prefs.getString("music_artist", "Tippen zum Öffnen");
        boolean playing = prefs.getBoolean("music_playing", false);
        boolean shuffle = prefs.getBoolean("music_shuffle", false);
        String repeat = prefs.getString("music_repeat", "all");
        int progress = Math.max(0, Math.min(100, prefs.getInt("music_progress", 0)));
        long posMs = Math.max(0L, prefs.getLong("music_pos_ms", 0L));
        long durMs = Math.max(0L, prefs.getLong("music_dur_ms", 0L));
        long remainMs = Math.max(0L, durMs - posMs);

        Bundle opts = manager.getAppWidgetOptions(widgetId);
        int minHeight = opts != null ? opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0) : 0;
        boolean expanded = minHeight >= 108;

        boolean crystal = "crystal".equals(prefs.getString("glass_theme", "oled"));
        boolean floating = prefs.getBoolean("widget_floating", true);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.music_widget);
        views.setInt(R.id.music_widget_root, "setBackgroundResource", floating ? R.drawable.widget_bg_transparent : (crystal ? R.drawable.optimus_widget_bg_crystal : R.drawable.optimus_widget_bg));
        views.setInt(R.id.music_art_tile, "setBackgroundResource", crystal ? R.drawable.widget_art_bg_crystal : R.drawable.widget_art_bg);
        views.setTextViewText(R.id.music_widget_title, title);
        views.setTextViewText(R.id.music_widget_artist, artist);

        views.setViewVisibility(R.id.music_compact_controls, expanded ? View.GONE : View.VISIBLE);
        views.setViewVisibility(R.id.music_progress_compact, expanded ? View.GONE : View.VISIBLE);
        views.setViewVisibility(R.id.music_expanded_section, expanded ? View.VISIBLE : View.GONE);

        int playRes = playing ? R.drawable.ic_w_pause : R.drawable.ic_w_play;
        int shuffleRes = shuffle ? R.drawable.ic_w_shuffle_on : R.drawable.ic_w_shuffle_off;
        int repeatRes = "one".equals(repeat)
                ? R.drawable.ic_w_repeat_one_on
                : ("all".equals(repeat) ? R.drawable.ic_w_repeat_on : R.drawable.ic_w_repeat_off);

        // Bare floating crisp white icons matching Liquid Glass reference
        views.setImageViewResource(R.id.music_btn_play_c, playRes);
        views.setImageViewResource(R.id.music_btn_shuffle_c, shuffleRes);
        views.setProgressBar(R.id.music_progress_compact, 100, progress, false);

        views.setImageViewResource(R.id.music_btn_play, playRes);
        views.setImageViewResource(R.id.music_btn_shuffle, shuffleRes);
        views.setImageViewResource(R.id.music_btn_repeat, repeatRes);
        views.setProgressBar(R.id.music_progress_expanded, 100, progress, false);
        views.setTextViewText(R.id.music_time_cur, formatTime(posMs));
        views.setTextViewText(R.id.music_time_dur, durMs > 0 ? "-" + formatTime(remainMs) : "-0:00");

        views.setOnClickPendingIntent(R.id.music_widget_root, createOpenIntent(context, 200 + widgetId));

        PendingIntent togglePi = createBroadcastAction(context, 300 + widgetId, "music_toggle");
        PendingIntent nextPi = createBroadcastAction(context, 320 + widgetId, "music_next");
        PendingIntent prevPi = createBroadcastAction(context, 340 + widgetId, "music_prev");
        PendingIntent shufflePi = createBroadcastAction(context, 360 + widgetId, "music_shuffle");
        PendingIntent repeatPi = createBroadcastAction(context, 380 + widgetId, "music_repeat");

        views.setOnClickPendingIntent(R.id.music_btn_play_c, togglePi);
        views.setOnClickPendingIntent(R.id.music_btn_next_c, nextPi);
        views.setOnClickPendingIntent(R.id.music_btn_prev_c, prevPi);
        views.setOnClickPendingIntent(R.id.music_btn_shuffle_c, shufflePi);

        views.setOnClickPendingIntent(R.id.music_btn_play, togglePi);
        views.setOnClickPendingIntent(R.id.music_btn_next, nextPi);
        views.setOnClickPendingIntent(R.id.music_btn_prev, prevPi);
        views.setOnClickPendingIntent(R.id.music_btn_shuffle, shufflePi);
        views.setOnClickPendingIntent(R.id.music_btn_repeat, repeatPi);

        manager.updateAppWidget(widgetId, views);
    }

    private static PendingIntent createOpenIntent(Context context, int reqCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.putExtra("widget_action", "open_music");
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(
                context,
                reqCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static PendingIntent createBroadcastAction(Context context, int reqCode, String action) {
        Intent intent = new Intent(context, WidgetActionReceiver.class);
        intent.putExtra("widget_action", action);
        return PendingIntent.getBroadcast(
                context,
                reqCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static String formatTime(long ms) {
        long totalSec = Math.max(0L, ms / 1000L);
        long min = totalSec / 60L;
        long sec = totalSec % 60L;
        return min + ":" + (sec < 10 ? "0" + sec : String.valueOf(sec));
    }
}
