package __APP_ID__;

import android.hardware.biometrics.BiometricPrompt;
import android.hardware.biometrics.BiometricManager;
import android.os.Build;
import android.os.CancellationSignal;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BioLock")
public class BioLockPlugin extends Plugin {
    private boolean active = false;
    @PluginMethod public void authenticate(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (active || Build.VERSION.SDK_INT < 30) { call.reject("Biometrics unavailable"); return; }
            try {
                BiometricManager manager = getActivity().getSystemService(BiometricManager.class);
                if (manager == null || manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) != BiometricManager.BIOMETRIC_SUCCESS) { call.reject("No strong biometric available"); return; }
                active = true;
                new BiometricPrompt.Builder(getActivity()).setTitle("Unlock FinanceLedger")
                    .setSubtitle("Verify your identity")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                    .setNegativeButton("Use PIN", getActivity().getMainExecutor(), (d,w) -> { if(active){active=false;call.reject("Use PIN");} })
                    .build().authenticate(new CancellationSignal(), getActivity().getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) { if(active){active=false;call.resolve();} }
                        @Override public void onAuthenticationError(int code, CharSequence message) { if(active){active=false;call.reject(message.toString());} }
                    });
            } catch (Exception e) { active=false;call.reject("Biometric authentication unavailable"); }
        });
    }
}
