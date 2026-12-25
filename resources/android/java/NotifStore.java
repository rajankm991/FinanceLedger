package __APP_ID__;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Small queue in SharedPreferences, so alerts that arrive while the app is closed are not lost. */
public class NotifStore {
    private static final String PREFS = "notif_inbox";
    private static final String KEY = "queue";
    private static final int MAX = 200;
    private static final String CAPTURE = "capture_enabled";

    /** New capture requires consent in the signed-in app; logout pauses and clears the private queue. */
    public static synchronized boolean captureEnabled(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(CAPTURE, false);
    }
    public static synchronized boolean resumeCapture(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(CAPTURE, true).commit();
    }
    public static synchronized boolean pauseAndClear(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().putBoolean(CAPTURE, false).commit();
    }

    public static synchronized void bump(Context ctx, String key) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        p.edit().putInt(key, p.getInt(key, 0) + 1).apply();
    }
    public static synchronized int counter(Context ctx, String key) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(key, 0);
    }
    public static synchronized boolean add(Context ctx, JSONObject item) {
        if (!captureEnabled(ctx)) return false;
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray arr = new JSONArray(p.getString(KEY, "[]"));
            item.put("id", java.util.UUID.randomUUID().toString());
            arr.put(item);
            JSONArray keep = new JSONArray();
            for (int i = Math.max(0, arr.length() - MAX); i < arr.length(); i++) keep.put(arr.get(i));
            return p.edit().putString(KEY, keep.toString()).commit();
        } catch (JSONException e) {
            // Preserve the damaged queue instead of silently deleting outstanding alerts.
            return false;
        }
    }

    /** Returns everything queued (as a JSON array string) WITHOUT removing it. Call ack() once the items are saved. */
    public static synchronized String peek(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String s = p.getString(KEY, "[]");
        try {
            JSONArray arr = new JSONArray(s); boolean changed = false;
            for (int i=0;i<arr.length();i++) { JSONObject item=arr.getJSONObject(i); if (!item.has("id")) { item.put("id", java.util.UUID.randomUUID().toString()); changed=true; } }
            if (changed && !p.edit().putString(KEY, arr.toString()).commit()) throw new IllegalStateException("Queue save failed");
            return arr.toString();
        } catch (JSONException e) { throw new IllegalStateException("Queue unreadable", e); }
    }

    public static synchronized void ackIds(Context ctx, JSONArray ids) throws JSONException {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        java.util.HashSet<String> done = new java.util.HashSet<>();
        for (int i=0;i<ids.length();i++) done.add(ids.getString(i));
        JSONArray arr = new JSONArray(p.getString(KEY, "[]")), rest = new JSONArray();
        for (int i=0;i<arr.length();i++) {
            JSONObject item = arr.getJSONObject(i);
            if (!done.contains(item.optString("id"))) rest.put(item);
        }
        if (!p.edit().putString(KEY, rest.toString()).commit()) throw new JSONException("Queue save failed");
    }
    /** Removes the first count items (the ones peek() returned). Alerts that arrived since then stay queued. */
    public static synchronized void ack(Context ctx, int count) {
        if (count <= 0) return;
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray arr = new JSONArray(p.getString(KEY, "[]"));
            JSONArray rest = new JSONArray();
            for (int i = count; i < arr.length(); i++) rest.put(arr.get(i));
            if(!p.edit().putString(KEY, rest.toString()).commit()) throw new IllegalStateException("Queue save failed");
        } catch (JSONException e) {
            throw new IllegalStateException("Queue unreadable", e);
        }
    }
}
