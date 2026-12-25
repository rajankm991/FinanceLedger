package __APP_ID__;

import android.content.Intent;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

@CapacitorPlugin(name = "NotifInbox")
public class NotifInboxPlugin extends Plugin {

    @PluginMethod
    public void status(PluginCall call) {
        boolean on = NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName());
        JSObject r = new JSObject();
        r.put("enabled", on);
        r.put("connected", on && NotifListener.connected);
        r.put("captureEnabled", NotifStore.captureEnabled(getContext()));
        for (String key : new String[]{"seen", "captured", "filtered", "errors"}) r.put(key, NotifStore.counter(getContext(), key));
        call.resolve(r);
    }

    @PluginMethod
    public void resumeCapture(PluginCall call) {
        if (NotifStore.resumeCapture(getContext())) call.resolve(); else call.reject("Cannot enable capture");
    }

    @PluginMethod
    public void pauseAndClear(PluginCall call) {
        if (NotifStore.pauseAndClear(getContext())) call.resolve(); else call.reject("Cannot clear capture queue");
    }

    @PluginMethod
    public void reconnect(PluginCall call) {
        if (android.os.Build.VERSION.SDK_INT >= 24 && NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName())) {
            android.service.notification.NotificationListenerService.requestRebind(new android.content.ComponentName(getContext(), NotifListener.class));
        }
        call.resolve();
    }
    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); }
        catch (Exception e) { call.reject("Notification settings unavailable"); }
    }

    /** Returns the queued alerts without removing them; the web side calls ack() after it has saved them. */
    @PluginMethod
    public void peek(PluginCall call) {
        JSObject r = new JSObject();
        try {
            r.put("items", new JSArray(NotifStore.peek(getContext())));
        } catch (Exception e) {
            call.reject("Notification queue unavailable"); return;
        }
        call.resolve(r);
    }

    @PluginMethod
    public void ack(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids != null) { try { NotifStore.ackIds(getContext(), ids); call.resolve(); } catch (Exception e) { call.reject("Queue acknowledgement failed"); } return; }
        Integer n = call.getInt("count", 0);
        try { NotifStore.ack(getContext(), n == null ? 0 : n); call.resolve(); }
        catch (Exception e) { call.reject("Queue acknowledgement failed"); }
    }
}
