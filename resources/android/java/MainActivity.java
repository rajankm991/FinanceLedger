package __APP_ID__;

import android.os.Bundle;
import android.os.Build;
import android.view.View;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NotifInboxPlugin.class);   // must come before super.onCreate
        registerPlugin(BioLockPlugin.class);
        super.onCreate(savedInstanceState);
        // Finance inputs should not expose previous entries through WebView/Android autofill.
        WebView webView = getBridge() == null ? null : getBridge().getWebView();
        if (webView != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                webView.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
            } else {
                webView.getSettings().setSaveFormData(false);
            }
        }
    }
}
