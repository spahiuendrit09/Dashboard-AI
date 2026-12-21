package com.dashboardai.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.media.app.NotificationCompat.MediaStyle;

public class MusicMediaService extends Service {
    public static final String CHANNEL_ID = "dashboard_media_channel";
    public static final int NOTIFICATION_ID = 4401;

    public static final String ACTION_UPDATE = "com.dashboardai.app.media.UPDATE";
    public static final String ACTION_STOP = "com.dashboardai.app.media.STOP";
    public static final String ACTION_TOGGLE = "com.dashboardai.app.media.TOGGLE";
    public static final String ACTION_NEXT = "com.dashboardai.app.media.NEXT";
    public static final String ACTION_PREV = "com.dashboardai.app.media.PREV";
    public static final String ACTION_SHUFFLE = "com.dashboardai.app.media.SHUFFLE";
    public static final String ACTION_REPEAT = "com.dashboardai.app.media.REPEAT";

    private static Bitmap cachedArtwork;

    private MediaSessionCompat mediaSession;
    private String currentTitle = "Kein Titel aktiv";
    private String currentArtist = "Dashboard AI";
    private String currentAlbum = "Meine Musik";
    private boolean isPlaying = false;
    private boolean isShuffle = false;
    private String repeatMode = "all";
    private long positionMs = 0L;
    private long durationMs = 0L;

    public static void startOrUpdate(
            Context ctx,
            String title,
            String artist,
            String album,
            boolean playing,
            boolean shuffle,
            String repeat,
            long positionMs,
            long durationMs
    ) {
        Intent intent = new Intent(ctx, MusicMediaService.class);
        intent.setAction(ACTION_UPDATE);
        intent.putExtra("title", title);
        intent.putExtra("artist", artist);
        intent.putExtra("album", album);
        intent.putExtra("playing", playing);
        intent.putExtra("shuffle", shuffle);
        intent.putExtra("repeat", repeat);
        intent.putExtra("positionMs", positionMs);
        intent.putExtra("durationMs", durationMs);
        try {
            ContextCompat.startForegroundService(ctx, intent);
        } catch (Exception ignored) {
            // Android may restrict background FGS start if app is fully stopped
        }
    }

    public static void stop(Context ctx) {
        try {
            Intent intent = new Intent(ctx, MusicMediaService.class);
            intent.setAction(ACTION_STOP);
            ctx.startService(intent);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
        mediaSession = new MediaSessionCompat(this, "DashboardAIMediaSession");
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                MediaBridgePlugin.dispatchMediaAction("music_play", -1);
            }

            @Override
            public void onPause() {
                MediaBridgePlugin.dispatchMediaAction("music_pause", -1);
            }

            @Override
            public void onSkipToNext() {
                MediaBridgePlugin.dispatchMediaAction("music_next", -1);
            }

            @Override
            public void onSkipToPrevious() {
                MediaBridgePlugin.dispatchMediaAction("music_prev", -1);
            }

            @Override
            public void onSeekTo(long pos) {
                MediaBridgePlugin.dispatchMediaAction("music_seek", Math.max(0L, pos));
            }

            @Override
            public void onCustomAction(String action, Bundle extras) {
                if (ACTION_SHUFFLE.equals(action)) {
                    MediaBridgePlugin.dispatchMediaAction("music_shuffle", -1);
                } else if (ACTION_REPEAT.equals(action)) {
                    MediaBridgePlugin.dispatchMediaAction("music_repeat", -1);
                }
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            if (mediaSession != null) {
                mediaSession.setActive(false);
            }
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_TOGGLE.equals(action)) {
            MediaBridgePlugin.dispatchMediaAction("music_toggle", -1);
        } else if (ACTION_NEXT.equals(action)) {
            MediaBridgePlugin.dispatchMediaAction("music_next", -1);
        } else if (ACTION_PREV.equals(action)) {
            MediaBridgePlugin.dispatchMediaAction("music_prev", -1);
        } else if (ACTION_SHUFFLE.equals(action)) {
            MediaBridgePlugin.dispatchMediaAction("music_shuffle", -1);
        } else if (ACTION_REPEAT.equals(action)) {
            MediaBridgePlugin.dispatchMediaAction("music_repeat", -1);
        } else if (ACTION_UPDATE.equals(action)) {
            currentTitle = safeStr(intent.getStringExtra("title"), "Kein Titel aktiv");
            currentArtist = safeStr(intent.getStringExtra("artist"), "Dashboard AI");
            currentAlbum = safeStr(intent.getStringExtra("album"), "Meine Musik");
            isPlaying = intent.getBooleanExtra("playing", false);
            isShuffle = intent.getBooleanExtra("shuffle", false);
            repeatMode = safeStr(intent.getStringExtra("repeat"), "all");
            positionMs = Math.max(0L, intent.getLongExtra("positionMs", 0L));
            durationMs = Math.max(0L, intent.getLongExtra("durationMs", 0L));
        }

        updateSessionState();
        Notification notification = buildNotification();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Exception ignored) {
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopForeground(true);
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void updateSessionState() {
        if (mediaSession == null) return;

        Bitmap artwork = getGlassArtwork();
        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, currentAlbum)
                .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durationMs)
                .putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, artwork);
        mediaSession.setMetadata(meta.build());

        long actions = PlaybackStateCompat.ACTION_PLAY
                | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_SKIP_TO_NEXT
                | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                | PlaybackStateCompat.ACTION_SEEK_TO;

        int shuffleIcon = isShuffle ? R.drawable.ic_w_shuffle_on : R.drawable.ic_w_shuffle_off;
        String shuffleLabel = isShuffle ? "Zufall an" : "Zufall aus";

        int repeatIcon;
        String repeatLabel;
        if ("one".equals(repeatMode)) {
            repeatIcon = R.drawable.ic_w_repeat_one_on;
            repeatLabel = "Titel wiederholen";
        } else if ("all".equals(repeatMode)) {
            repeatIcon = R.drawable.ic_w_repeat_on;
            repeatLabel = "Alle wiederholen";
        } else {
            repeatIcon = R.drawable.ic_w_repeat_off;
            repeatLabel = "Wiederholen aus";
        }

        PlaybackStateCompat.Builder pb = new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(
                        isPlaying ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED,
                        positionMs,
                        isPlaying ? 1.0f : 0.0f
                )
                .addCustomAction(new PlaybackStateCompat.CustomAction.Builder(
                        ACTION_SHUFFLE, shuffleLabel, shuffleIcon
                ).build())
                .addCustomAction(new PlaybackStateCompat.CustomAction.Builder(
                        ACTION_REPEAT, repeatLabel, repeatIcon
                ).build());

        mediaSession.setPlaybackState(pb.build());
        mediaSession.setActive(true);
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.putExtra("widget_action", "open_music");
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                this,
                701,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int shuffleIcon = isShuffle ? R.drawable.ic_w_shuffle_on : R.drawable.ic_w_shuffle_off;
        int playIcon = isPlaying ? R.drawable.ic_w_pause : R.drawable.ic_w_play;
        int repeatIcon = "one".equals(repeatMode)
                ? R.drawable.ic_w_repeat_one_on
                : ("all".equals(repeatMode) ? R.drawable.ic_w_repeat_on : R.drawable.ic_w_repeat_off);

        MediaStyle mediaStyle = new MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(1, 2, 3);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_w_music)
                .setLargeIcon(getGlassArtwork())
                .setContentTitle(currentTitle)
                .setContentText(currentArtist)
                .setSubText(currentAlbum)
                .setContentIntent(contentIntent)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setSilent(true)
                .setOngoing(isPlaying)
                .setShowWhen(false)
                .addAction(shuffleIcon, "Zufall", serviceActionIntent(702, ACTION_SHUFFLE))
                .addAction(R.drawable.ic_w_prev, "Zurück", serviceActionIntent(703, ACTION_PREV))
                .addAction(playIcon, isPlaying ? "Pause" : "Abspielen", serviceActionIntent(704, ACTION_TOGGLE))
                .addAction(R.drawable.ic_w_next, "Weiter", serviceActionIntent(705, ACTION_NEXT))
                .addAction(repeatIcon, "Wiederholen", serviceActionIntent(706, ACTION_REPEAT))
                .setStyle(mediaStyle)
                .build();
    }

    private PendingIntent serviceActionIntent(int reqCode, String action) {
        Intent intent = new Intent(this, MusicMediaService.class);
        intent.setAction(action);
        return PendingIntent.getService(
                this,
                reqCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Musik-Wiedergabe",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Steuerung für den lokalen Musik-Player auf Sperrbildschirm und im Samsung Media-Player");
            channel.setShowBadge(false);
            channel.setSound(null, null);
            channel.enableVibration(false);
            NotificationManager mgr = getSystemService(NotificationManager.class);
            if (mgr != null) {
                mgr.createNotificationChannel(channel);
            }
        }
    }

    private static Bitmap getGlassArtwork() {
        if (cachedArtwork != null && !cachedArtwork.isRecycled()) {
            return cachedArtwork;
        }
        int size = 512;
        Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);

        Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        bg.setShader(new LinearGradient(
                0, 0, size, size,
                new int[]{Color.parseColor("#1D2330"), Color.parseColor("#0C0E14"), Color.parseColor("#171C28")},
                new float[]{0f, 0.52f, 1f},
                Shader.TileMode.CLAMP
        ));
        canvas.drawRect(0, 0, size, size, bg);

        // Soft silver-cyan glass orb highlight (top-left)
        Paint orb1 = new Paint(Paint.ANTI_ALIAS_FLAG);
        orb1.setShader(new RadialGradient(
                size * 0.25f, size * 0.2f, size * 0.55f,
                Color.parseColor("#44FFFFFF"),
                Color.TRANSPARENT,
                Shader.TileMode.CLAMP
        ));
        canvas.drawCircle(size * 0.25f, size * 0.2f, size * 0.55f, orb1);

        // Subtle cool bottom-right reflection
        Paint orb2 = new Paint(Paint.ANTI_ALIAS_FLAG);
        orb2.setShader(new RadialGradient(
                size * 0.8f, size * 0.82f, size * 0.48f,
                Color.parseColor("#2A93C5FD"),
                Color.TRANSPARENT,
                Shader.TileMode.CLAMP
        ));
        canvas.drawCircle(size * 0.8f, size * 0.82f, size * 0.48f, orb2);

        // Crisp translucent glass emblem ring
        Paint glassDisc = new Paint(Paint.ANTI_ALIAS_FLAG);
        glassDisc.setColor(Color.parseColor("#1FFFFFFF"));
        canvas.drawCircle(size / 2f, size / 2f, 128f, glassDisc);

        Paint rim = new Paint(Paint.ANTI_ALIAS_FLAG);
        rim.setStyle(Paint.Style.STROKE);
        rim.setStrokeWidth(3f);
        rim.setShader(new LinearGradient(
                size / 2f - 128f, size / 2f - 128f, size / 2f + 128f, size / 2f + 128f,
                Color.parseColor("#CCFFFFFF"), Color.parseColor("#26FFFFFF"), Shader.TileMode.CLAMP
        ));
        canvas.drawCircle(size / 2f, size / 2f, 128f, rim);

        // Clean monochrome music note
        Paint note = new Paint(Paint.ANTI_ALIAS_FLAG);
        note.setColor(Color.parseColor("#F2FFFFFF"));
        note.setStyle(Paint.Style.STROKE);
        note.setStrokeWidth(14f);
        note.setStrokeCap(Paint.Cap.ROUND);
        note.setStrokeJoin(Paint.Join.ROUND);

        Path stem = new Path();
        stem.moveTo(222f, 304f);
        stem.lineTo(222f, 206f);
        stem.lineTo(312f, 188f);
        stem.lineTo(312f, 286f);
        canvas.drawPath(stem, note);

        Paint noteFill = new Paint(Paint.ANTI_ALIAS_FLAG);
        noteFill.setColor(Color.parseColor("#F2FFFFFF"));
        canvas.drawOval(new RectF(182f, 284f, 228f, 326f), noteFill);
        canvas.drawOval(new RectF(272f, 266f, 318f, 308f), noteFill);

        cachedArtwork = bmp;
        return bmp;
    }

    private static String safeStr(String s, String fallback) {
        return (s == null || s.trim().isEmpty()) ? fallback : s;
    }
}
