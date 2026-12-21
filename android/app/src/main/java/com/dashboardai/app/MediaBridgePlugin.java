package com.dashboardai.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.lang.ref.WeakReference;

@CapacitorPlugin(name = "MediaBridge")
public class MediaBridgePlugin extends Plugin {
    private static WeakReference<MediaBridgePlugin> activeInstance = new WeakReference<>(null);

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        MediaBridgePlugin cur = activeInstance.get();
        if (cur == this) {
            activeInstance.clear();
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void updateMedia(PluginCall call) {
        String title = call.getString("title", "Kein Titel aktiv");
        String artist = call.getString("artist", "Dashboard AI");
        String album = call.getString("album", "Meine Musik");
        boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", false));
        boolean shuffle = Boolean.TRUE.equals(call.getBoolean("shuffle", false));
        String repeat = call.getString("repeat", "all");
        long positionMs = toLong(call.getDouble("positionMs", 0.0));
        long durationMs = toLong(call.getDouble("durationMs", 0.0));

        MusicMediaService.startOrUpdate(
                getContext(),
                title,
                artist,
                album,
                playing,
                shuffle,
                repeat == null ? "all" : repeat,
                Math.max(0L, positionMs),
                Math.max(0L, durationMs)
        );
        call.resolve();
    }

    @PluginMethod
    public void stopMedia(PluginCall call) {
        MusicMediaService.stop(getContext());
        call.resolve();
    }

    public static boolean dispatchMediaAction(String action, long value) {
        MediaBridgePlugin plugin = activeInstance.get();
        if (plugin == null) return false;
        JSObject data = new JSObject();
        data.put("action", action);
        if (value >= 0L) {
            data.put("value", value);
        }
        plugin.notifyListeners("mediaAction", data);
        return true;
    }

    private static long toLong(Double val) {
        if (val == null || Double.isNaN(val) || Double.isInfinite(val)) return 0L;
        return Math.round(val);
    }
}
