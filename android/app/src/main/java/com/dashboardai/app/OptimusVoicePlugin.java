package com.dashboardai.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.lang.ref.WeakReference;
import java.util.ArrayList;

@CapacitorPlugin(
        name = "OptimusVoice",
        permissions = {
                @Permission(
                        alias = "microphone",
                        strings = { Manifest.permission.RECORD_AUDIO }
                )
        }
)
public class OptimusVoicePlugin extends Plugin {
    public static final String KEY_PENDING_WAKE_CMD = "pending_wake_command";

    private static WeakReference<OptimusVoicePlugin> activeInstance = new WeakReference<>(null);
    private static volatile boolean activelyListening = false;

    private SpeechRecognizer recognizer;
    private boolean isListening = false;
    private String pendingLang = "de-DE";
    private boolean pendingWakeMode = false;

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    public static boolean isActivelyListening() {
        return activelyListening;
    }

    public static boolean dispatchWakeEvent(String command) {
        OptimusVoicePlugin plugin = activeInstance.get();
        if (plugin == null) return false;
        JSObject data = new JSObject();
        data.put("command", command == null ? "" : command);
        plugin.notifyListeners("wakeDetected", data);
        return true;
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        boolean onDevice = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext());
        ret.put("available", onDevice || SpeechRecognizer.isRecognitionAvailable(getContext()));
        ret.put("onDevice", onDevice);
        PermissionState state = getPermissionState("microphone");
        ret.put("permission", state == PermissionState.GRANTED ? "granted" : state == PermissionState.DENIED ? "denied" : "prompt");
        call.resolve(ret);
    }

    @PluginMethod
    public void ensurePermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("microphone", call, "ensurePermCallback");
    }

    @PermissionCallback
    private void ensurePermCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("microphone") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void startWakeService(PluginCall call) {
        pendingLang = call.getString("lang", "de-DE");
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "wakeServicePermCallback");
            return;
        }
        OptimusWakeService.start(getContext(), pendingLang);
        JSObject ret = new JSObject();
        ret.put("started", true);
        call.resolve(ret);
    }

    @PermissionCallback
    private void wakeServicePermCallback(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            call.resolve(ret);
            return;
        }
        OptimusWakeService.start(getContext(), pendingLang);
        JSObject ret = new JSObject();
        ret.put("started", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopWakeService(PluginCall call) {
        OptimusWakeService.stop(getContext());
        call.resolve();
    }

    @PluginMethod
    public void isWakeServiceRunning(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("running", OptimusWakeService.isRunning());
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingWake(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(WidgetBridgePlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String pendingAction = prefs.getString(WidgetBridgePlugin.KEY_PENDING_ACTION, "");
        String cmd = prefs.getString(KEY_PENDING_WAKE_CMD, "");
        boolean hasWake = "wake_optimus".equals(pendingAction);
        if (hasWake) {
            prefs.edit()
                    .remove(WidgetBridgePlugin.KEY_PENDING_ACTION)
                    .remove(KEY_PENDING_WAKE_CMD)
                    .apply();
        }
        JSObject ret = new JSObject();
        ret.put("triggered", hasWake);
        ret.put("command", cmd == null ? "" : cmd);
        call.resolve(ret);
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        pendingLang = call.getString("lang", "de-DE");
        pendingWakeMode = Boolean.TRUE.equals(call.getBoolean("wakeMode", false));
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "listenPermCallback");
            return;
        }
        startNativeRecognizer(pendingLang, pendingWakeMode, call);
    }

    @PermissionCallback
    private void listenPermCallback(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            JSObject err = new JSObject();
            err.put("code", "not-allowed");
            err.put("message", "Mikrofon-Berechtigung fehlt. Bitte in den Android App-Einstellungen erlauben.");
            notifyListeners("voiceError", err);
            call.reject("Mikrofon-Berechtigung wurde nicht erteilt.");
            return;
        }
        startNativeRecognizer(pendingLang, pendingWakeMode, call);
    }

    private void startNativeRecognizer(String lang, boolean wakeMode, PluginCall call) {
        if (getActivity() == null) {
            call.reject("Aktivität nicht bereit.");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                // Hintergrund-Wake-Dienst kurz pausieren, damit sich beide nicht ums Mikrofon streiten
                if (OptimusWakeService.isRunning()) {
                    OptimusWakeService.pause(getContext());
                }

                boolean useOnDevice = wakeMode
                        && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                        && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext());

                if (!useOnDevice && !SpeechRecognizer.isRecognitionAvailable(getContext())) {
                    JSObject err = new JSObject();
                    err.put("code", "unavailable");
                    err.put("message", "Kein Android-Sprachdienst installiert (z. B. Google-App).");
                    notifyListeners("voiceError", err);
                    call.reject("Sprachdienst nicht verfügbar.");
                    return;
                }
                destroyRecognizerLocked();

                recognizer = useOnDevice
                        ? SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext())
                        : SpeechRecognizer.createSpeechRecognizer(getContext());

                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override
                    public void onReadyForSpeech(Bundle params) {
                        isListening = true;
                        activelyListening = true;
                        notifyListeners("voiceReady", new JSObject());
                    }

                    @Override
                    public void onBeginningOfSpeech() {}

                    @Override
                    public void onRmsChanged(float rmsdB) {}

                    @Override
                    public void onBufferReceived(byte[] buffer) {}

                    @Override
                    public void onEndOfSpeech() {
                        isListening = false;
                    }

                    @Override
                    public void onError(int error) {
                        isListening = false;
                        activelyListening = false;
                        JSObject err = new JSObject();
                        err.put("code", mapErrorCode(error));
                        err.put("message", mapErrorMessage(error));
                        notifyListeners("voiceError", err);
                        notifyListeners("voiceEnd", new JSObject());
                        destroyRecognizerLocked();
                        if (!wakeMode && OptimusWakeService.isRunning()) {
                            OptimusWakeService.resume(getContext());
                        }
                    }

                    @Override
                    public void onResults(Bundle results) {
                        isListening = false;
                        activelyListening = false;
                        ArrayList<String> matches = results != null
                                ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                        if (matches != null && !matches.isEmpty() && matches.get(0) != null && !matches.get(0).trim().isEmpty()) {
                            JSObject data = new JSObject();
                            data.put("text", matches.get(0).trim());
                            JSArray alts = new JSArray();
                            for (String m : matches) {
                                if (m != null && !m.trim().isEmpty()) alts.put(m.trim());
                            }
                            data.put("alternatives", alts);
                            notifyListeners("voiceFinal", data);
                        } else {
                            JSObject err = new JSObject();
                            err.put("code", "no-speech");
                            err.put("message", "Ich habe nichts gehört. Tipp nochmal aufs Mikrofon.");
                            notifyListeners("voiceError", err);
                        }
                        notifyListeners("voiceEnd", new JSObject());
                        destroyRecognizerLocked();
                        if (!wakeMode && OptimusWakeService.isRunning()) {
                            OptimusWakeService.resume(getContext());
                        }
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        ArrayList<String> partial = partialResults != null
                                ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                        if (partial != null && !partial.isEmpty() && partial.get(0) != null) {
                            String txt = partial.get(0).trim();
                            if (!txt.isEmpty()) {
                                JSObject data = new JSObject();
                                data.put("text", txt);
                                JSArray alts = new JSArray();
                                for (String m : partial) {
                                    if (m != null && !m.trim().isEmpty()) alts.put(m.trim());
                                }
                                data.put("alternatives", alts);
                                notifyListeners("voicePartial", data);
                            }
                        }
                    }

                    @Override
                    public void onEvent(int eventType, Bundle params) {}
                });

                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                if (wakeMode) {
                    intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
                    intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2200L);
                    intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1600L);
                }
                intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());

                recognizer.startListening(intent);
                isListening = true;
                activelyListening = true;
                call.resolve();
            } catch (Exception ex) {
                isListening = false;
                activelyListening = false;
                JSObject err = new JSObject();
                err.put("code", "start-failed");
                err.put("message", "Mikrofon konnte nicht gestartet werden.");
                notifyListeners("voiceError", err);
                call.reject(ex.getMessage());
            }
        });
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> {
                try {
                    if (recognizer != null && isListening) {
                        recognizer.stopListening();
                    }
                } catch (Exception ignored) {}
                isListening = false;
                activelyListening = false;
                call.resolve();
            });
        } else {
            call.resolve();
        }
    }

    @PluginMethod
    public void cancelListening(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> {
                destroyRecognizerLocked();
                isListening = false;
                activelyListening = false;
                if (OptimusWakeService.isRunning()) {
                    OptimusWakeService.resume(getContext());
                }
                call.resolve();
            });
        } else {
            call.resolve();
        }
    }

    private void destroyRecognizerLocked() {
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
    protected void handleOnDestroy() {
        OptimusVoicePlugin cur = activeInstance.get();
        if (cur == this) activeInstance.clear();
        destroyRecognizerLocked();
        activelyListening = false;
        super.handleOnDestroy();
    }

    private String mapErrorCode(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "not-allowed";
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "no-speech";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "network";
            case SpeechRecognizer.ERROR_AUDIO:
                return "audio-capture";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "busy";
            default:
                return "error";
        }
    }

    private String mapErrorMessage(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Mikrofon-Berechtigung fehlt. Bitte in den Android App-Einstellungen erlauben.";
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "Ich habe nichts gehört. Tipp einfach nochmal aufs Mikrofon.";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "Spracherkennung braucht kurz Internet (Android-Sprachdienst).";
            case SpeechRecognizer.ERROR_AUDIO:
                return "Mikrofon wird gerade von einer anderen App blockiert.";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "Spracherkennung ist noch kurz beschäftigt — gleich nochmal probieren.";
            default:
                return "Spracherkennung konnte nicht abgeschlossen werden.";
        }
    }
}
