package com.dashboardai.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import java.util.ArrayList;

/**
 * Leichtgewichtiger Hintergrund-Dienst zum Aufwecken von Optimus via „Hey Optimus“,
 * auch wenn die App minimiert oder auf dem Startbildschirm ist.
 */
public class OptimusWakeService extends Service {
    public static final String CHANNEL_ID = "optimus_wake_channel";
    public static final int NOTIFICATION_ID = 4402;

    public static final String ACTION_START = "com.dashboardai.app.wake.START";
    public static final String ACTION_PAUSE = "com.dashboardai.app.wake.PAUSE";
    public static final String ACTION_RESUME = "com.dashboardai.app.wake.RESUME";
    public static final String ACTION_STOP = "com.dashboardai.app.wake.STOP";

    private static volatile boolean running = false;
    private static volatile boolean paused = false;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private String currentLang = "de-DE";
    private boolean isStopping = false;
    private int errorStreak = 0;
    private long lastWakeAt = 0L;

    private final Runnable restartRunnable = this::startWakeRecognizer;

    public static boolean isRunning() {
        return running;
    }

    public static void start(Context ctx, String lang) {
        if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        Intent intent = new Intent(ctx, OptimusWakeService.class);
        intent.setAction(ACTION_START);
        intent.putExtra("lang", lang == null || lang.isEmpty() ? "de-DE" : lang);
        try {
            ContextCompat.startForegroundService(ctx, intent);
        } catch (Exception ignored) {
        }
    }

    public static void pause(Context ctx) {
        if (!running) return;
        try {
            Intent intent = new Intent(ctx, OptimusWakeService.class);
            intent.setAction(ACTION_PAUSE);
            ctx.startService(intent);
        } catch (Exception ignored) {
        }
    }

    public static void resume(Context ctx) {
        if (!running) return;
        try {
            Intent intent = new Intent(ctx, OptimusWakeService.class);
            intent.setAction(ACTION_RESUME);
            ctx.startService(intent);
        } catch (Exception ignored) {
        }
    }

    public static void stop(Context ctx) {
        try {
            Intent intent = new Intent(ctx, OptimusWakeService.class);
            intent.setAction(ACTION_STOP);
            ctx.startService(intent);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_START;

        if (ACTION_STOP.equals(action)) {
            isStopping = true;
            running = false;
            paused = false;
            mainHandler.removeCallbacks(restartRunnable);
            destroyRecognizer();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            running = false;
            stopSelf();
            return START_NOT_STICKY;
        }

        if (intent != null && intent.hasExtra("lang")) {
            String l = intent.getStringExtra("lang");
            if (l != null && !l.isEmpty()) currentLang = l;
        }

        if (ACTION_PAUSE.equals(action)) {
            paused = true;
            mainHandler.removeCallbacks(restartRunnable);
            destroyRecognizer();
            return START_STICKY;
        }

        if (ACTION_RESUME.equals(action)) {
            paused = false;
            errorStreak = 0;
            ensureForegroundNotification();
            scheduleRestart(400L);
            return START_STICKY;
        }

        // ACTION_START
        isStopping = false;
        paused = false;
        running = true;
        errorStreak = 0;
        if (!ensureForegroundNotification()) {
            running = false;
            stopSelf();
            return START_NOT_STICKY;
        }
        scheduleRestart(250L);
        return START_STICKY;
    }

    private boolean ensureForegroundNotification() {
        Notification notification = buildNotification();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private void scheduleRestart(long delayMs) {
        mainHandler.removeCallbacks(restartRunnable);
        if (isStopping || paused || !running) return;
        mainHandler.postDelayed(restartRunnable, delayMs);
    }

    private void startWakeRecognizer() {
        if (isStopping || paused || !running) return;
        destroyRecognizer();

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && SpeechRecognizer.isOnDeviceRecognitionAvailable(this)) {
                recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
            } else if (SpeechRecognizer.isRecognitionAvailable(this)) {
                recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            } else {
                running = false;
                stopForeground(true);
                stopSelf();
                return;
            }
        } catch (Exception ignored) {
            scheduleRestart(2500L);
            return;
        }

        recognizer.setRecognitionListener(new RecognitionListener() {
            @Override
            public void onReadyForSpeech(Bundle params) {
                errorStreak = 0;
            }

            @Override
            public void onBeginningOfSpeech() {}

            @Override
            public void onRmsChanged(float rmsdB) {}

            @Override
            public void onBufferReceived(byte[] buffer) {}

            @Override
            public void onEndOfSpeech() {}

            @Override
            public void onError(int error) {
                destroyRecognizer();
                if (isStopping || paused || !running) return;
                if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    running = false;
                    stopForeground(true);
                    stopSelf();
                    return;
                }
                if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                    scheduleRestart(550L);
                    return;
                }
                if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                    scheduleRestart(1400L);
                    return;
                }
                errorStreak = Math.min(errorStreak + 1, 5);
                long backoff = Math.min(8000L, 1600L * errorStreak);
                scheduleRestart(backoff);
            }

            @Override
            public void onResults(Bundle results) {
                ArrayList<String> matches = results != null
                        ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                String cmd = OptimusWakeMatcher.extractFromList(matches);
                destroyRecognizer();
                if (cmd != null) {
                    handleWakeDetected(cmd);
                    return;
                }
                if (!isStopping && !paused && running) {
                    scheduleRestart(450L);
                }
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                if (isStopping || paused || !running) return;
                ArrayList<String> partials = partialResults != null
                        ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                String cmd = OptimusWakeMatcher.extractFromList(partials);
                if (cmd == null) return;
                // Wenn schon ein Befehl nach „Hey Optimus“ angefangen wurde, auf finales Ergebnis warten
                if (!cmd.isEmpty()) return;
                destroyRecognizer();
                handleWakeDetected("");
            }

            @Override
            public void onEvent(int eventType, Bundle params) {}
        });

        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, currentLang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, currentLang);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2200L);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1600L);
        intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());

        try {
            recognizer.startListening(intent);
        } catch (Exception ignored) {
            destroyRecognizer();
            scheduleRestart(2200L);
        }
    }

    private void handleWakeDetected(String commandAfterWake) {
        long now = System.currentTimeMillis();
        if (now - lastWakeAt < 2800L) {
            scheduleRestart(600L);
            return;
        }
        lastWakeAt = now;
        paused = true; // Mic sofort für die eigentliche Befehlseingabe freigeben
        mainHandler.removeCallbacks(restartRunnable);

        String cmd = commandAfterWake == null ? "" : commandAfterWake.trim();
        boolean dispatchedInApp = OptimusVoicePlugin.dispatchWakeEvent(cmd);

        if (!MainActivity.isInForeground || !dispatchedInApp) {
            SharedPreferences prefs = getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                    .putString(WidgetBridgePlugin.KEY_PENDING_ACTION, "wake_optimus")
                    .putString(OptimusVoicePlugin.KEY_PENDING_WAKE_CMD, cmd)
                    .apply();

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.putExtra("widget_action", "wake_optimus");
            openIntent.putExtra("wake_command", cmd);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            try {
                startActivity(openIntent);
            } catch (Exception ignored) {
            }
        }

        // Sicherheits-Fallback: falls Optimus nach 14s keinen Befehl mehr aufnimmt, wieder zuhören
        mainHandler.postDelayed(() -> {
            if (!isStopping && running && paused && !OptimusVoicePlugin.isActivelyListening()) {
                paused = false;
                scheduleRestart(400L);
            }
        }, 14000L);
    }

    private void destroyRecognizer() {
        try {
            if (recognizer != null) {
                recognizer.cancel();
                recognizer.destroy();
                recognizer = null;
            }
        } catch (Exception ignored) {
            recognizer = null;
        }
    }

    @Override
    public void onDestroy() {
        isStopping = true;
        running = false;
        paused = false;
        mainHandler.removeCallbacks(restartRunnable);
        destroyRecognizer();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.putExtra("widget_action", "open_optimus");
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
                this,
                801,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, OptimusWakeService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(
                this,
                802,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_w_spark)
                .setContentTitle("Optimus hört zu")
                .setContentText("Sag „Hey Optimus“, um mich zu rufen")
                .setContentIntent(contentPi)
                .setOngoing(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setShowWhen(false)
                .addAction(0, "Stopp", stopPi)
                .build();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Optimus Wake-Word",
                    NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Hält „Hey Optimus“ im Hintergrund bereit");
            ch.setShowBadge(false);
            ch.setSound(null, null);
            ch.enableVibration(false);
            NotificationManager mgr = getSystemService(NotificationManager.class);
            if (mgr != null) mgr.createNotificationChannel(ch);
        }
    }
}
