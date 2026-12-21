package com.dashboardai.app;

import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Tolerante deutsche & englische Wake-Word-Erkennung für „Hey Optimus“. */
public final class OptimusWakeMatcher {
    private static final Pattern WAKE_PREFIX = Pattern.compile(
            "(?:^|\\s)(?:hey|ey|he|hi|hallo|ok|okay|yo|oye|hei|eh)?\\s*(?:optimus|optimuss|opti\\s+mus{1,2}|optemus)\\b[,:;.!?\\-]*\\s*(.*)$",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    // Tolerantere Erkennung nur wenn ein eindeutiges Wake-Prefix davor steht (verhindert Fehlalarme wie „optimal“)
    private static final Pattern WAKE_FUZZY = Pattern.compile(
            "(?:^|\\s)(?:hey|ey|he|hi|hallo|ok|okay|yo|hei)\\s+(?:optimist|optimum|octimus|optimas|optimuz|optima|optimis|opti\\s+muss)\\b[,:;.!?\\-]*\\s*(.*)$",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private OptimusWakeMatcher() {}

    /**
     * Gibt den Text nach dem Wake-Word zurück (leer = nur „Hey Optimus“ gerufen),
     * oder {@code null}, wenn kein Wake-Word erkannt wurde.
     */
    public static String extractWakeCommand(String raw) {
        if (raw == null) return null;
        String text = raw.trim();
        if (text.isEmpty()) return null;
        String norm = text.toLowerCase(Locale.GERMAN).replaceAll("\\s+", " ");

        Matcher m1 = WAKE_PREFIX.matcher(norm);
        if (m1.find()) {
            return extractTrailing(text, m1.start(1), m1.end(1), m1.group(1));
        }
        Matcher m2 = WAKE_FUZZY.matcher(norm);
        if (m2.find()) {
            return extractTrailing(text, m2.start(1), m2.end(1), m2.group(1));
        }
        return null;
    }

    public static String extractFromList(List<String> candidates) {
        if (candidates == null) return null;
        for (String c : candidates) {
            String hit = extractWakeCommand(c);
            if (hit != null) return hit;
        }
        return null;
    }

    private static String extractTrailing(String original, int start, int end, String fallback) {
        if (fallback == null) return "";
        String cleaned = fallback.trim();
        if (cleaned.isEmpty()) return "";
        try {
            if (start >= 0 && end <= original.length() && start < end) {
                return original.substring(start, end).trim();
            }
        } catch (Exception ignored) {
        }
        return cleaned;
    }
}
