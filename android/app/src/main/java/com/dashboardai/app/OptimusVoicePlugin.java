package com.dashboardai.app;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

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
    private SpeechRecognizer recognizer;
    private boolean isListening = false;
    private String pendingLang = "de-DE";

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", SpeechRecognizer.isRecognitionAvailable(getContext()));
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
    public void startListening(PluginCall call) {
        pendingLang = call.getString("lang", "de-DE");
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "listenPermCallback");
            return;
        }
        startNativeRecognizer(pendingLang, call);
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
        startNativeRecognizer(pendingLang, call);
    }

    private void startNativeRecognizer(String lang, PluginCall call) {
        if (getActivity() == null) {
            call.reject("Aktivität nicht bereit.");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                    JSObject err = new JSObject();
                    err.put("code", "unavailable");
                    err.put("message", "Kein Android-Sprachdienst installiert (z. B. Google-App).");
                    notifyListeners("voiceError", err);
                    call.reject("Sprachdienst nicht verfügbar.");
                    return;
                }
                destroyRecognizerLocked();

                recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override
                    public void onReadyForSpeech(Bundle params) {
                        isListening = true;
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
                        JSObject err = new JSObject();
                        err.put("code", mapErrorCode(error));
                        err.put("message", mapErrorMessage(error));
                        notifyListeners("voiceError", err);
                        notifyListeners("voiceEnd", new JSObject());
                        destroyRecognizerLocked();
                    }

                    @Override
                    public void onResults(Bundle results) {
                        isListening = false;
                        ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (matches != null && !matches.isEmpty() && matches.get(0) != null && !matches.get(0).trim().isEmpty()) {
                            JSObject data = new JSObject();
                            data.put("text", matches.get(0).trim());
                            notifyListeners("voiceFinal", data);
                        } else {
                            JSObject err = new JSObject();
                            err.put("code", "no-speech");
                            err.put("message", "Ich habe nichts gehört. Tipp nochmal aufs Mikrofon.");
                            notifyListeners("voiceError", err);
                        }
                        notifyListeners("voiceEnd", new JSObject());
                        destroyRecognizerLocked();
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        ArrayList<String> partial = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (partial != null && !partial.isEmpty() && partial.get(0) != null) {
                            String txt = partial.get(0).trim();
                            if (!txt.isEmpty()) {
                                JSObject data = new JSObject();
                                data.put("text", txt);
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
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());

                recognizer.startListening(intent);
                isListening = true;
                call.resolve();
            } catch (Exception ex) {
                isListening = false;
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
        destroyRecognizerLocked();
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
