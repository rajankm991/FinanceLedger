package __APP_ID__;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NotifInboxPlugin.class);   // must come before super.onCreate
        registerPlugin(BioLockPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
