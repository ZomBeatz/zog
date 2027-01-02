package com.zombeatz.zog;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import java.util.Set;

/** Shows the games, which are ordinary web pages kept inside the app. */
public class MainActivity extends Activity {
  private static final int LIGHT_BARS = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
  private FrameLayout frame;
  private WebView web;
  private ClipboardManager clips;
  private volatile TextToSpeech tts;
  /** 1 = a voice is ready, 0 = still looking, -1 = none on this phone. */
  private volatile int speaks = 0;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    web = new WebView(this);
    web.setBackgroundColor(Color.TRANSPARENT);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.getSettings().setTextZoom(100);
    web.getSettings().setSupportZoom(false);
    clips = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
    web.addJavascriptInterface(new Bridge(), "ZogApp");
    frame = new FrameLayout(this);
    frame.addView(web);
    if (Build.VERSION.SDK_INT >= 30) frame.setOnApplyWindowInsetsListener((v, all) -> {
      Insets in = all.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
      v.setPadding(in.left, in.top, in.right, in.bottom);
      return WindowInsets.CONSUMED;
    });
    setContentView(frame);
    paint(0xff17151f);
    // Saves belong to this exact address. Changing it would lose everyone's progress.
    web.loadUrl("file:///android_asset/index.html");
  }

  /** Match the bars around the game to its background. */
  private void paint(int color) {
    boolean light = Color.luminance(color) > .35f;
    frame.setBackgroundColor(color);
    getWindow().setStatusBarColor(color);
    getWindow().setNavigationBarColor(color);
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController bars = getWindow().getInsetsController();
      if (bars != null) bars.setSystemBarsAppearance(light ? LIGHT_BARS : 0, LIGHT_BARS);
    } else frame.setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
  }

  /** Pick an English voice that works offline, an American one if there is one. */
  private void findVoice() {
    if (tts != null) return;
    tts = new TextToSpeech(this, status -> {
      if (status != TextToSpeech.SUCCESS) { speaks = -1; return; }
      Voice best = null;
      try {
        Set<Voice> all = tts.getVoices();
        if (all != null) for (Voice v : all) {
          Set<String> features = v.getFeatures();
          if (v.isNetworkConnectionRequired() || !"en".equals(v.getLocale().getLanguage())) continue;
          if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
          boolean us = "US".equals(v.getLocale().getCountry()), had = best != null && "US".equals(best.getLocale().getCountry());
          if (best == null || us && !had || us == had && v.getName().compareTo(best.getName()) < 0) best = v;
        }
        if (best == null || tts.setVoice(best) != TextToSpeech.SUCCESS) { speaks = -1; return; }
      } catch (RuntimeException e) { speaks = -1; return; } // some phones' speech engines throw here
      tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
        @Override public void onStart(String id) { }
        @Override public void onDone(String id) { }
        @Override public void onError(String id) { speaks = -1; }
      });
      speaks = 1;
    });
  }

  /** What the games can ask the app to do, as window.ZogApp. */
  private class Bridge {
    @JavascriptInterface public void color(String css) {
      try { int c = Color.parseColor(css); runOnUiThread(() -> paint(c)); } catch (IllegalArgumentException e) { /* keep the old color */ }
    }
    /** What was copied last, for the Paste button. Only text, and nothing when there is none. */
    @JavascriptInterface public String paste() {
      try {
        ClipData c = clips == null ? null : clips.getPrimaryClip();
        CharSequence t = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).coerceToText(MainActivity.this);
        return t == null ? "" : t.toString();
      } catch (RuntimeException e) { return ""; }
    }
    /** Keep the screen on, or let it turn off by itself again. */
    @JavascriptInterface public void bright(boolean on) {
      runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
    }
    /** Print the puzzle that's on the page, with Android's own print screen. */
    @JavascriptInterface public void print() {
      runOnUiThread(() -> { PrintManager p = (PrintManager) getSystemService(PRINT_SERVICE); if (p != null) p.print("ZOG", web.createPrintDocumentAdapter("ZOG"), null); });
    }
    /** Keep the screen the way it's turned now, or let it turn with the phone again. */
    @JavascriptInterface public void turn(boolean hold) {
      runOnUiThread(() -> setRequestedOrientation(hold ? ActivityInfo.SCREEN_ORIENTATION_LOCKED : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED));
    }
    @JavascriptInterface public void wake() { runOnUiThread(MainActivity.this::findVoice); }
    @JavascriptInterface public int voice() { return speaks; }
    @JavascriptInterface public void say(String text) { TextToSpeech t = tts; if (t != null && speaks == 1) t.speak(text, TextToSpeech.QUEUE_FLUSH, null, "zog"); }
    @JavascriptInterface public void hush() { TextToSpeech t = tts; if (t != null) t.stop(); }
  }

  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { if (tts != null) tts.shutdown(); web.destroy(); super.onDestroy(); }
}
