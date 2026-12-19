package com.kasadefteri.app;

import android.content.pm.PackageManager;

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Parmak izi / yüz tanıma ile uygulama kilidini açar (androidx.biometric). Doğrulama cihazda
 * yapılır; biyometrik veri uygulamaya gelmez. iOS'taki BiometricPlugin.swift ile aynı arayüz:
 * Biometric.check() → { available, type: "finger" | "face" | "bio" | "none" }
 * Biometric.verify({ reason, title, cancel }) → başarılıysa çözülür; değilse "cancel" | "fail" | "unavailable" koduyla reddedilir.
 */
@CapacitorPlugin(name = "Biometric")
public class BiometricPlugin extends Plugin {
    private static final int AUTH = BiometricManager.Authenticators.BIOMETRIC_WEAK;

    @PluginMethod
    public void check(PluginCall call) {
        boolean ok = BiometricManager.from(getContext()).canAuthenticate(AUTH) == BiometricManager.BIOMETRIC_SUCCESS;
        PackageManager pm = getContext().getPackageManager();
        boolean finger = pm.hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
        boolean face = pm.hasSystemFeature("android.hardware.biometrics.face");
        JSObject r = new JSObject();
        r.put("available", ok);
        r.put("type", !ok ? "none" : finger && !face ? "finger" : face && !finger ? "face" : "bio");
        call.resolve(r);
    }

    @PluginMethod
    public void verify(PluginCall call) {
        if (BiometricManager.from(getContext()).canAuthenticate(AUTH) != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject("Biyometrik doğrulama kullanılamıyor", "unavailable");
            return;
        }
        String title = call.getString("title", "Moneta");
        String reason = call.getString("reason", "");
        String cancel = call.getString("cancel", "Şifre kullan");
        getActivity().runOnUiThread(() -> {
            FragmentActivity act = (FragmentActivity) getActivity();
            BiometricPrompt prompt = new BiometricPrompt(act, ContextCompat.getMainExecutor(act), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                    JSObject r = new JSObject();
                    r.put("ok", true);
                    call.resolve(r);
                }

                @Override
                public void onAuthenticationError(int code, @NonNull CharSequence msg) {
                    boolean cancelled = code == BiometricPrompt.ERROR_USER_CANCELED || code == BiometricPrompt.ERROR_NEGATIVE_BUTTON || code == BiometricPrompt.ERROR_CANCELED;
                    call.reject(msg.toString(), cancelled ? "cancel" : "fail");
                }
                // onAuthenticationFailed: tek bir başarısız deneme; istem açık kalır, kullanıcı yeniden dener.
            });
            BiometricPrompt.PromptInfo.Builder b = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setNegativeButtonText(cancel)
                .setAllowedAuthenticators(AUTH);
            if (!reason.isEmpty()) b.setSubtitle(reason);
            prompt.authenticate(b.build());
        });
    }
}
