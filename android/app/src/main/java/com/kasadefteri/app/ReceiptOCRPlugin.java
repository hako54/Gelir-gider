package com.kasadefteri.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.graphics.Rect;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/**
 * Fiş / fatura fotoğrafındaki yazıları cihaz üzerinde (Google ML Kit) okur; fotoğraf hiçbir
 * sunucuya gönderilmez. iOS'taki ReceiptOCRPlugin.swift ile aynı arayüz:
 * ReceiptOCR.recognize({ image: base64 jpeg }) → { items: [{ text, x, y, w, h }] } (0–1, y yukarıdan).
 * Fiş yan ya da ters çekilmiş olabilir: 4 yön denenir, en çok yazı okunan yön seçilir.
 */
@CapacitorPlugin(name = "ReceiptOCR")
public class ReceiptOCRPlugin extends Plugin {

    @PluginMethod
    public void recognize(PluginCall call) {
        String b64 = call.getString("image");
        if (b64 == null) { call.reject("Fotoğraf okunamadı"); return; }
        new Thread(() -> {
            TextRecognizer rec = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                Bitmap src = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (src == null) { call.reject("Fotoğraf okunamadı"); return; }
                Text best = null; Bitmap bestBmp = src; int bestScore = -1;
                for (int deg : new int[] { 0, 90, 270, 180 }) {
                    Bitmap bmp = deg == 0 ? src : rotate(src, deg);
                    Text t = Tasks.await(rec.process(InputImage.fromBitmap(bmp, 0)));
                    int sc = score(t);
                    if (sc > bestScore) { bestScore = sc; best = t; bestBmp = bmp; }
                }
                float W = bestBmp.getWidth(), H = bestBmp.getHeight();
                JSArray items = new JSArray();
                if (best != null) {
                    for (Text.TextBlock b : best.getTextBlocks()) {
                        for (Text.Line l : b.getLines()) {
                            Rect r = l.getBoundingBox();
                            if (r == null) continue;
                            JSObject o = new JSObject();
                            o.put("text", l.getText());
                            o.put("x", r.left / W);
                            o.put("y", r.top / H);
                            o.put("w", r.width() / W);
                            o.put("h", r.height() / H);
                            items.put(o);
                        }
                    }
                }
                JSObject ret = new JSObject();
                ret.put("items", items);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Yazı tanınamadı: " + e.getMessage());
            } finally {
                rec.close();
            }
        }).start();
    }

    private static Bitmap rotate(Bitmap src, int deg) {
        Matrix m = new Matrix();
        m.postRotate(deg);
        return Bitmap.createBitmap(src, 0, 0, src.getWidth(), src.getHeight(), m, true);
    }

    /** Doğru yönde okunan metin anlamlı kelimeler içerir: 3+ harf/rakamlı kelimelerin harf sayısı. */
    private static int score(Text t) {
        int s = 0;
        for (Text.TextBlock b : t.getTextBlocks())
            for (Text.Line l : b.getLines())
                for (Text.Element e : l.getElements()) {
                    String w = e.getText().replaceAll("[^\\p{L}\\p{N}]", "");
                    if (w.length() >= 3) s += w.length();
                }
        return s;
    }
}
