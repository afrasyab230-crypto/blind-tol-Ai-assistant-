package com.blindtool.app;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private static final int PICK = 1;
    private volatile boolean away = false;
    private OutputStream cur;
    private Uri curUri;
    private String curMime = "application/octet-stream";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
        }
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("https://blindtool.local")) return false;
                openExternal(u);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                try {
                    startActivityForResult(p.createIntent(), PICK);
                } catch (Exception e) {
                    chooser = null;
                    return false;
                }
                return true;
            }
        });
        try {
            InputStream in = getAssets().open("index.html");
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            web.loadDataWithBaseURL("https://blindtool.local/", bo.toString("UTF-8"), "text/html", "UTF-8", null);
        } catch (Exception e) {
            String list = "";
            try { list = java.util.Arrays.toString(getAssets().list("")); } catch (Exception x) { }
            web.loadDataWithBaseURL(null, "<h2>index.html was not found inside this app.</h2><p>Assets found: " + list + "</p><p>" + e + "</p>", "text/html", "UTF-8", null);
        }
    }

    private void openExternal(String u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u)));
        } catch (Exception e) { }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            chooser = null;
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        away = true;
        web.resumeTimers();
    }

    @Override
    protected void onResume() {
        super.onResume();
        away = false;
        web.resumeTimers();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    class Bridge {
        @JavascriptInterface
        public String openFile(String name, String mime) {
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                curUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                cur = getContentResolver().openOutputStream(curUri);
                curMime = mime;
                return "OK";
            } catch (Exception e) {
                return "ERROR: " + e.getMessage();
            }
        }

        @JavascriptInterface
        public void writeChunk(String b64) {
            try {
                cur.write(Base64.decode(b64, Base64.DEFAULT));
            } catch (Exception e) { }
        }

        @JavascriptInterface
        public String closeFile(final boolean share) {
            try {
                cur.close();
                cur = null;
                if (share) {
                    final Uri u = curUri;
                    final String mime = curMime;
                    runOnUiThread(new Runnable() {
                        public void run() {
                            try {
                                Intent i = new Intent(Intent.ACTION_SEND);
                                i.setType(mime);
                                i.putExtra(Intent.EXTRA_STREAM, u);
                                i.setClipData(ClipData.newRawUri("file", u));
                                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                Intent ch = Intent.createChooser(i, "Share");
                                ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                startActivity(ch);
                            } catch (Exception e) {
                                Toast.makeText(MainActivity.this, "Sharing failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                            }
                        }
                    });
                }
                return "Downloads";
            } catch (Exception e) {
                return "ERROR: " + e.getMessage();
            }
        }

        @JavascriptInterface
        public void shareText(final String text) {
            runOnUiThread(new Runnable() {
                public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    try {
                        startActivity(Intent.createChooser(i, "Share"));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Sharing failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public void openUrl(final String u) {
            runOnUiThread(new Runnable() {
                public void run() { openExternal(u); }
            });
        }

        @JavascriptInterface
        public void startBackground() {
            startForegroundService(new Intent(MainActivity.this, BgService.class));
        }

        @JavascriptInterface
        public void stopBackground() {
            stopService(new Intent(MainActivity.this, BgService.class));
        }

        @JavascriptInterface
        public void goHome() {
            runOnUiThread(new Runnable() {
                public void run() { moveTaskToBack(true); }
            });
        }

        @JavascriptInterface
        public String getPref(String k) {
            return getSharedPreferences("bt", MODE_PRIVATE).getString(k, "");
        }

        @JavascriptInterface
        public void setPref(String k, String v) {
            getSharedPreferences("bt", MODE_PRIVATE).edit().putString(k, v).apply();
        }

        @JavascriptInterface
        public boolean isBackground() {
            return away;
        }

        @JavascriptInterface
        public void showNotice(String title, String text) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            nm.createNotificationChannel(new NotificationChannel("done", "Finished tasks", NotificationManager.IMPORTANCE_DEFAULT));
            PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, new Intent(MainActivity.this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
            nm.notify(2, new Notification.Builder(MainActivity.this, "done")
                    .setContentTitle(title)
                    .setContentText(text)
                    .setSmallIcon(android.R.drawable.stat_notify_sync_noanim)
                    .setContentIntent(pi)
                    .setAutoCancel(true)
                    .build());
        }
    }
}
