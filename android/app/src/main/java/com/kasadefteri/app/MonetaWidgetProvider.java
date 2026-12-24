package com.kasadefteri.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

/** Ana ekran widget'ı: bu ayın durumu, gecikenler ve sıradaki 3 ödeme (iOS MonetaWidget ile aynı veri). */
public class MonetaWidgetProvider extends AppWidgetProvider {
    private static final int GREEN = 0xFF14924F, RED = 0xFFD6362E, BLUE = 0xFF1A5ED1, INK = 0xFF1B2333, INK3 = 0xFF6B7385;
    private static final int[][] ROWS = {
        {R.id.w_r1, R.id.w_r1_name, R.id.w_r1_when, R.id.w_r1_amt},
        {R.id.w_r2, R.id.w_r2_name, R.id.w_r2_when, R.id.w_r2_amt},
        {R.id.w_r3, R.id.w_r3_name, R.id.w_r3_when, R.id.w_r3_amt},
    };

    public static void updateAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, MonetaWidgetProvider.class));
        if (ids.length > 0) new MonetaWidgetProvider().onUpdate(ctx, m, ids);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        RemoteViews v = build(ctx);
        for (int id : ids) mgr.updateAppWidget(id, v);
    }

    private static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.moneta_widget);
        Intent open = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        String json = ctx.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE).getString(WidgetBridgePlugin.KEY, null);
        JSONObject s = null;
        try { if (json != null) s = new JSONObject(json); } catch (Exception ignored) { }
        if (s == null) {
            v.setTextViewText(R.id.w_month, "");
            v.setTextViewText(R.id.w_head_label, ctx.getString(R.string.widget_empty));
            v.setTextViewText(R.id.w_head, "");
            v.setViewVisibility(R.id.w_late, View.GONE);
            for (int[] r : ROWS) v.setViewVisibility(r[0], View.GONE);
            return v;
        }
        v.setTextViewText(R.id.w_month, s.optString("month"));
        v.setTextViewText(R.id.w_head_label, s.optString("headLabel", "Bu ay kalan"));
        v.setTextViewText(R.id.w_head, s.optString("head", s.optString("net")));
        String tone = s.optString("tone", s.optBoolean("neg") ? "neg" : "pos");
        v.setTextColor(R.id.w_head, "neg".equals(tone) ? RED : "due".equals(tone) ? INK : GREEN);
        JSONObject late = s.optJSONObject("late");
        if (late != null) {
            String amt = late.optString("amt");
            v.setTextViewText(R.id.w_late, "! " + late.optString("text") + (amt.isEmpty() ? "" : " · " + amt));
            v.setViewVisibility(R.id.w_late, View.VISIBLE);
        } else v.setViewVisibility(R.id.w_late, View.GONE);
        JSONArray next = s.optJSONArray("next");
        for (int i = 0; i < ROWS.length; i++) {
            JSONObject it = next != null ? next.optJSONObject(i) : null;
            if (it == null) { v.setViewVisibility(ROWS[i][0], View.GONE); continue; }
            v.setViewVisibility(ROWS[i][0], View.VISIBLE);
            v.setTextViewText(ROWS[i][1], it.optString("name"));
            v.setTextViewText(ROWS[i][2], it.optString("when"));
            v.setTextColor(ROWS[i][2], it.optBoolean("late") ? RED : INK3);
            v.setTextViewText(ROWS[i][3], it.optString("amt"));
            v.setTextColor(ROWS[i][3], it.optBoolean("inc") ? GREEN : INK);
        }
        return v;
    }
}
