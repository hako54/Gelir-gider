package com.kasadefteri.app;

import android.content.Context;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Web tarafının (www/js/app.js → syncWidget) hazırladığı özeti saklar ve ana ekran widget'ını yeniler. */
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    public static final String PREFS = "moneta_widget";
    public static final String KEY = "summary";

    @PluginMethod
    public void update(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("json eksik"); return; }
        Context ctx = getContext();
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
        MonetaWidgetProvider.updateAll(ctx);
        call.resolve();
    }
}
