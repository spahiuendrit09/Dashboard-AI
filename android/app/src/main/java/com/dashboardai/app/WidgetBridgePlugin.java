package com.dashboardai.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    public static final String PREFS_NAME = "optimus_widgets";
    public static final String KEY_PENDING_ACTION = "pending_action";

    @PluginMethod
    public void updateWidgets(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor ed = prefs.edit();

        ed.putString("optimus_sub", call.getString("optimusSub", "Dashboard · Kalender · Fokus"));
        ed.putString("music_title", call.getString("musicTitle", "Kein Titel aktiv"));
        ed.putString("music_artist", call.getString("musicArtist", "Tippen zum Öffnen"));
        ed.putBoolean("music_playing", Boolean.TRUE.equals(call.getBoolean("musicPlaying", false)));
        ed.putBoolean("music_shuffle", Boolean.TRUE.equals(call.getBoolean("musicShuffle", false)));
        ed.putString("music_repeat", call.getString("musicRepeat", "all"));
        Integer progress = call.getInt("musicProgress", 0);
        ed.putInt("music_progress", progress == null ? 0 : Math.max(0, Math.min(100, progress)));
        Double posMs = call.getDouble("musicPosMs", 0.0);
        Double durMs = call.getDouble("musicDurMs", 0.0);
        ed.putLong("music_pos_ms", posMs == null ? 0L : Math.max(0L, Math.round(posMs)));
        ed.putLong("music_dur_ms", durMs == null ? 0L : Math.max(0L, Math.round(durMs)));
        ed.putString("cal_header", call.getString("calHeader", "Kalender"));
        ed.putString("cal_line1", call.getString("calLine1", "Keine Termine geplant"));
        ed.putString("cal_line2", call.getString("calLine2", ""));
        ed.putString("cal_line3", call.getString("calLine3", ""));
        ed.putString("market_value", call.getString("marketValue", "–"));
        ed.putString("market_change", call.getString("marketChange", "Heute 0,0 %"));
        ed.putBoolean("market_up", Boolean.TRUE.equals(call.getBoolean("marketUp", true)));
        ed.putString("market_tickers", call.getString("marketTickers", "Noch keine Positionen"));
        ed.putString("glass_theme", call.getString("glassTheme", "oled"));
        ed.putBoolean("widget_floating", Boolean.TRUE.equals(call.getBoolean("widgetFloating", true)));
        ed.apply();

        refreshAllWidgets(ctx);
        call.resolve();
    }

    @PluginMethod
    public void getPendingAction(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String action = prefs.getString(KEY_PENDING_ACTION, "");
        if (action != null && !action.isEmpty()) {
            prefs.edit().remove(KEY_PENDING_ACTION).apply();
        }
        JSObject ret = new JSObject();
        ret.put("action", action == null ? "" : action);
        call.resolve(ret);
    }

    public static void refreshAllWidgets(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        refreshClass(ctx, mgr, OptimusWidgetProvider.class);
        refreshClass(ctx, mgr, MusicWidgetProvider.class);
        refreshClass(ctx, mgr, CalendarWidgetProvider.class);
        refreshClass(ctx, mgr, MarketWidgetProvider.class);
    }

    private static void refreshClass(Context ctx, AppWidgetManager mgr, Class<?> cls) {
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, cls));
        if (ids == null || ids.length == 0) return;
        android.content.Intent intent = new android.content.Intent(ctx, cls);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        ctx.sendBroadcast(intent);
    }
}
