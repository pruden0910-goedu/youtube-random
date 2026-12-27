package kr.random.youtube;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageInstaller;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.Toast;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.*;

public class MainActivity extends Activity {
    private static final String AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";
    private final Random random = new Random();
    private WebView web;
    private FrameLayout root;
    /** 버튼은 모두 player.js가 영상 화면 안에 그린다. 화면이 안 뜰 때만 이 버튼이 나온다. */
    private ImageButton retry;
    private boolean wide, locked, busy, ready;
    private volatile boolean newer;
    private final Runnable showRetry = () -> { if (!ready) retry.setVisibility(View.VISIBLE); };
    private volatile String script;
    /** 고친 player.js를 앱을 다시 설치하지 않고 받아 온다. */
    private static final String HOME = "https://raw.githubusercontent.com/pruden0910-goedu/youtube-random/main/";
    private boolean updated, upgrading, serving;
    private volatile boolean back;

    /** 앱이 가려져도 화면에 보이는 것으로 알려 영상이 멈추지 않게 한다. */
    private static class Player extends WebView {
        Player(Context c) { super(c); }
        @Override protected void onWindowVisibilityChanged(int v) { super.onWindowVisibilityChanged(View.VISIBLE); }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try (InputStream in = getAssets().open("player.js")) { script = read(in); }
        catch (IOException e) { throw new IllegalStateException(e); }

        // 화면을 돌릴 때 안드로이드가 넣는 늘어나는 효과를 뺀다.
        WindowManager.LayoutParams turn = getWindow().getAttributes();
        turn.rotationAnimation = WindowManager.LayoutParams.ROTATION_ANIMATION_JUMPCUT;
        getWindow().setAttributes(turn);

        noteCrashes();
        makeWeb();

        retry = new ImageButton(this);
        retry.setImageResource(R.drawable.ic_next);
        retry.setBackgroundColor(Color.TRANSPARENT);
        retry.setContentDescription("다른 영상");
        retry.setOnClickListener(v -> play());
        retry.setVisibility(View.GONE);

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        root.setOnApplyWindowInsetsListener((v, i) -> {
            if (wide) v.setPadding(0, 0, 0, 0);
            else v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
            return i;
        });
        root.addView(web);
        root.addView(retry, new FrameLayout.LayoutParams(dp(64), dp(64), Gravity.CENTER));
        setContentView(root);
        layout(getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE);
        PlayService.toggle = () -> tell("toggle()");
        PlayService.next = this::skip;
        play();
    }

    private void makeWeb() {
        web = new Player(this);
        web.setBackgroundColor(Color.BLACK);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(new Bridge(), "rpApp");
    }

    /** 앱이 오류로 꺼지면 오류 내용을 남긴다. 설정에서 볼 수 있다. */
    private void noteCrashes() {
        final Thread.UncaughtExceptionHandler before = Thread.getDefaultUncaughtExceptionHandler();
        final android.content.SharedPreferences store = getPreferences(MODE_PRIVATE);
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            StringBuilder s = new StringBuilder(e.toString());
            for (Throwable x = e; x != null; x = x.getCause())
                for (StackTraceElement l : x.getStackTrace())
                    if (l.getClassName().startsWith("kr.random")) { s.append(" @").append(l.getFileName()).append(':').append(l.getLineNumber()); break; }
            store.edit().putString("crash", when(System.currentTimeMillis()) + " " + s).commit();
            if (before != null) before.uncaughtException(t, e);
        });
    }

    private static String when(long t) { return new java.text.SimpleDateFormat("M/d HH:mm", Locale.KOREA).format(new Date(t)); }

    /** 휴대폰이 적어 둔, 앱이 꺼진 이유 */
    private String exits() {
        StringBuilder s = new StringBuilder();
        if (Build.VERSION.SDK_INT >= 30)
            for (android.app.ApplicationExitInfo x : getSystemService(android.app.ActivityManager.class).getHistoricalProcessExitReasons(getPackageName(), 0, 4))
                s.append(when(x.getTimestamp())).append(" 이유").append(x.getReason()).append('/').append(x.getStatus()).append(" 중요도").append(x.getImportance())
                    .append(' ').append(x.getPss() / 1024).append("MB ").append(x.getDescription()).append('\n');
        String c = getPreferences(MODE_PRIVATE).getString("crash", ""), g = getPreferences(MODE_PRIVATE).getString("gone", "");
        if (!c.isEmpty()) s.append("오류 ").append(c).append('\n');
        if (!g.isEmpty()) s.append("화면 되살림 ").append(g).append('\n');
        return s.toString().trim();
    }

    /** 알림의 다음 버튼. 음악 모드이면 목록의 다음 노래, 아니면 다른 영상을 튼다. */
    private void skip() {
        web.evaluateJavascript("!!(window.rp && rp.next && rp.next())", r -> { if (!"true".equals(r) && !isDestroyed()) play(); });
    }

    /** 음악 검색을 대신 보내고 받은 것을 그대로 player.js에 준다. */
    private void post(String url, String body) {
        new Thread(() -> {
            String got = "";
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                c.setRequestProperty("Content-Type", "application/json");
                c.setRequestProperty("Origin", "https://music.youtube.com");
                c.setRequestProperty("User-Agent", AGENT);
                c.setDoOutput(true);
                try (OutputStream out = c.getOutputStream()) { out.write(body.getBytes("UTF-8")); }
                try (InputStream in = c.getInputStream()) { got = read(in); } finally { c.disconnect(); }
            } catch (IOException e) { /* 빈 것을 주면 player.js가 실패를 알린다 */ }
            final String text = org.json.JSONObject.quote(got);
            runOnUiThread(() -> { if (!isDestroyed()) tell("got(" + text + ")"); });
        }).start();
    }

    /** 처음 재생될 때 백그라운드 재생을 켜 두고, 그 뒤로는 상태만 알린다. */
    private void state(boolean on, String title) {
        if (isDestroyed()) return;
        PlayService.state(on, title);
        if (serving || !on) return;
        try { startForegroundService(new Intent(this, PlayService.class)); serving = true; }
        catch (RuntimeException e) { /* 앱이 가려진 채로는 켤 수 없다. 다음에 다시 한다. */ }
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    /** 작은 화면과 전체 화면을 바꾼다. */
    private void layout(boolean on) {
        wide = on;
        tell("wide(" + on + ")");
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = root.getWindowInsetsController();
            if (c == null) c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (on) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
            }
        } else {
            int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (on) f |= View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
            root.setSystemUiVisibility(f);
        }
        root.requestApplyInsets();
    }

    private void tell(String call) { web.evaluateJavascript("window.rp && rp." + call, null); }

    /** player.js의 버튼이 부르는 것 */
    private class Bridge {
        @JavascriptInterface public void ready() { runOnUiThread(() -> { ready = true; back = false; retry.setVisibility(View.GONE); }); }
        @JavascriptInterface public void state(boolean on, String title) { runOnUiThread(() -> MainActivity.this.state(on, title == null ? "" : title)); }
        @JavascriptInterface public void next() { runOnUiThread(() -> play()); }
        @JavascriptInterface public void wide(boolean on) { runOnUiThread(() -> { if (on) MainActivity.this.wide(); else small(); }); }
        @JavascriptInterface public void quality(String q) { if (q.matches("[a-z0-9]+")) getPreferences(MODE_PRIVATE).edit().putString("q", q).apply(); }
        @JavascriptInterface public void post(String url, String body) { if (url.startsWith("https://music.youtube.com/youtubei/")) MainActivity.this.post(url, body); }
        /** 음악을 듣는 시간이 앞에 튼 영상의 우선순위를 바꾸지 않게 한다. */
        @JavascriptInterface public void music() { getPreferences(MODE_PRIVATE).edit().putString("last", "").apply(); }
        /** 로그인된 유튜브 앱이나 브라우저에서 그 채널의 구독 화면을 연다. */
        @JavascriptInterface public void subscribe(String channel) {
            if (!channel.matches("UC[A-Za-z0-9_-]{22}")) return;
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/channel/" + channel + "?sub_confirmation=1"))); }
                catch (android.content.ActivityNotFoundException e) { Toast.makeText(MainActivity.this, "유튜브를 열 수 없습니다", Toast.LENGTH_LONG).show(); }
            });
        }
        @JavascriptInterface public String exits() { try { return MainActivity.this.exits(); } catch (RuntimeException e) { return e.toString(); } }
        /** 배터리 절약이 재생을 끄지 않게 허락받는다. 이미 풀려 있으면 true */
        @JavascriptInterface public boolean unlimited() { return getSystemService(android.os.PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()); }
        @JavascriptInterface public void askUnlimited() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); }
                catch (android.content.ActivityNotFoundException e) { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); }
            });
        }
        @JavascriptInterface public void upgrade() { runOnUiThread(() -> MainActivity.this.upgrade()); }
    }

    /** 가로 영상이면 화면을 눕혀 넓게 쓰고, 세로 영상이면 세운 채로 꽉 채운다. */
    private void wide() {
        locked = true;
        layout(true);
        web.evaluateJavascript("!!(window.rp && rp.tall())", r -> {
            if (wide) setRequestedOrientation("true".equals(r) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        });
    }

    private void small() {
        locked = true;
        // 영상이 가려진 다음에 돌려야 커졌다 작아지는 모습이 안 보인다.
        layout(false);
        root.postDelayed(() -> setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT), 60);
    }

    /** 버튼을 쓴 적이 없으면 휴대폰을 눕히고 세우는 대로 따라간다. */
    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        boolean land = c.orientation == Configuration.ORIENTATION_LANDSCAPE;
        if (!locked && land != wide) layout(land);
    }

    /** 고른 화질과 화면 상태를 앞에 붙인 player.js */
    private String script() {
        return "window.__rpQuality='" + getPreferences(MODE_PRIVATE).getString("q", "auto") + "';window.__rpWide=" + wide + ";window.__rpUpgrade=" + newer + ";window.__rpBack=" + back + ";" + script;
    }

    @Override protected void onDestroy() {
        PlayService.toggle = PlayService.next = null;
        stopService(new Intent(this, PlayService.class));
        web.destroy();
        super.onDestroy();
    }
    @Override public void onBackPressed() { if (wide) small(); else super.onBackPressed(); }

    private class Client extends WebViewClient {
        /** 영상을 그리는 쪽만 꺼졌을 때 앱까지 꺼지지 않게, 화면을 새로 만들어 보던 곳부터 잇는다. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v != web || isDestroyed()) return true;
            getPreferences(MODE_PRIVATE).edit().putString("gone", when(System.currentTimeMillis()) + (d.didCrash() ? " 오류" : " 메모리")).apply();
            String url = v.getUrl();
            root.removeView(v);
            v.destroy();
            makeWeb();
            root.addView(web, 0);
            back = true;
            if (url != null && url.contains("/watch?v=")) web.loadUrl(url); else play();
            return true;
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (Picker.isAd(u.getHost(), u.getPath()))
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            if (!q.isForMainFrame() || !"GET".equals(q.getMethod())) return null;
            try { return page(u.toString(), q.getRequestHeaders()); }
            catch (IOException e) { return null; }
        }
        /** 유튜브 앱이나 다른 사이트로 빠져나가지 않게 한다. */
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            String h = q.getUrl().getHost();
            return !"https".equals(q.getUrl().getScheme()) || h == null || !(h.equals("youtube.com") || h.endsWith(".youtube.com"));
        }
        @Override public void onPageStarted(WebView v, String url, Bitmap icon) {
            ready = false;
            root.removeCallbacks(showRetry);
            root.postDelayed(showRetry, 8000);
        }
        @Override public void onPageFinished(WebView v, String url) { v.evaluateJavascript(script(), null); }
    }

    /** 영상 페이지를 받아 맨 앞에 player.js를 넣는다. 광고 정보가 읽히기 전에 실행되어야 하기 때문이다. */
    private WebResourceResponse page(String url, Map<String, String> headers) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        for (Map.Entry<String, String> h : headers.entrySet()) c.setRequestProperty(h.getKey(), h.getValue());
        String cookie = CookieManager.getInstance().getCookie(url);
        if (cookie != null) c.setRequestProperty("Cookie", cookie);
        try {
            String type = c.getContentType();
            if (c.getResponseCode() != 200 || type == null || !type.startsWith("text/html")) return null;
            List<String> set = c.getHeaderFields().get("Set-Cookie");
            if (set != null) for (String s : set) CookieManager.getInstance().setCookie(url, s);
            String html = Picker.inject(read(c.getInputStream()), script());
            return new WebResourceResponse("text/html", "UTF-8", new ByteArrayInputStream(html.getBytes("UTF-8")));
        } finally { c.disconnect(); }
    }

    private static String read(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
        return out.toString("UTF-8");
    }

    private void play() {
        if (busy) return;
        busy = true;
        learnFromLast();
        final double[] weights = weights();
        new Thread(() -> {
            update();
            String id = null;
            int topic = 0;
            boolean network = true;
            for (int i = 0; i < 4 && id == null; i++) {
                topic = Picker.topic(weights, random);
                try {
                    id = Picker.pick(Picker.ids(search(Picker.word(topic, random))), seen(), random);
                    network = true;
                } catch (IOException e) { network = false; }
            }
            final String found = id;
            final int chosen = topic;
            final boolean online = network;
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                busy = false;
                if (found == null) {
                    showRetry.run();
                    tell("idle()");
                    Toast.makeText(this, online ? "영상을 못 찾았습니다" : "인터넷 연결이 안 됩니다", Toast.LENGTH_LONG).show();
                } else {
                    remember(found, chosen);
                    web.loadUrl("https://m.youtube.com/watch?v=" + found);
                }
            });
        }).start();
    }

    /** 앱을 켤 때마다 한 번 새 player.js와 새 앱이 있는지 본다. 못 받으면 앱에 든 것을 그대로 쓴다. */
    private void update() {
        if (updated) return;
        updated = true;
        try {
            String s = get("player.js");
            if (s.contains("window.rpApp") && s.trim().endsWith("})();")) script = s;
            final int newest = Integer.parseInt(get("version.txt").trim());
            if (newest > getPackageManager().getPackageInfo(getPackageName(), 0).versionCode)
                { newer = true; runOnUiThread(() -> tell("upgrade()")); }
        } catch (Exception e) { /* 다음에 켤 때 다시 본다 */ }
    }

    private static HttpURLConnection open(String file) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(HOME + file).openConnection();
        c.setConnectTimeout(3000);
        c.setReadTimeout(5000);
        if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException(file); }
        return c;
    }

    private static String get(String file) throws IOException {
        HttpURLConnection c = open(file);
        try { return read(c.getInputStream()); } finally { c.disconnect(); }
    }

    /** 새 앱을 받아 덮어 설치한다. 서명이 다르면 안드로이드가 설치를 막는다. */
    private void upgrade() {
        if (!getPackageManager().canRequestPackageInstalls()) {
            Toast.makeText(this, "이 앱의 설치를 허용한 뒤 다시 눌러 주세요", Toast.LENGTH_LONG).show();
            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            return;
        }
        if (upgrading) return;
        upgrading = true;
        Toast.makeText(this, "새 버전을 받는 중입니다", Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            try {
                HttpURLConnection c = open("youtube-random.apk");
                PackageInstaller pi = getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                p.setAppPackageName(getPackageName());
                try (PackageInstaller.Session s = pi.openSession(pi.createSession(p))) {
                    try (InputStream in = c.getInputStream(); OutputStream out = s.openWrite("app", 0, -1)) {
                        byte[] buf = new byte[16384];
                        for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                        s.fsync(out);
                    }
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    s.commit(PendingIntent.getBroadcast(this, 0, new Intent(this, Installed.class), flags).getIntentSender());
                } finally { c.disconnect(); }
                runOnUiThread(() -> upgrading = false);
            } catch (Exception e) {
                runOnUiThread(() -> { upgrading = false; Toast.makeText(this, "새 버전을 받지 못했습니다", Toast.LENGTH_LONG).show(); });
            }
        }).start();
    }

    /** 안드로이드가 보내는 설치 결과. 확인 창을 띄우거나 실패를 알린다. */
    public static class Installed extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (ask != null) c.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } else if (st != PackageInstaller.STATUS_SUCCESS && st != PackageInstaller.STATUS_FAILURE_ABORTED)
                Toast.makeText(c, "설치하지 못했습니다", Toast.LENGTH_LONG).show();
        }
    }

    private String search(String word) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL("https://www.youtube.com/results?hl=ko&gl=KR&search_query="
            + URLEncoder.encode(word, "UTF-8")).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        c.setRequestProperty("User-Agent", AGENT);
        c.setRequestProperty("Accept-Language", "ko-KR,ko");
        try (InputStream in = c.getInputStream()) {
            return read(in);
        } finally { c.disconnect(); }
    }

    private List<String> seen() {
        return Arrays.asList(getPreferences(MODE_PRIVATE).getString("seen", "").split(","));
    }

    private double[] weights() {
        double[] w = new double[Picker.TOPICS.length];
        for (int i = 0; i < w.length; i++)
            // 음악은 음악 모드에서만 듣는다. 저장된 번호가 밀리지 않게 주제는 남겨 두고 뽑지만 않는다.
            w[i] = Picker.TOPICS[i][0].equals("노래") ? 0 : Double.parseDouble(getPreferences(MODE_PRIVATE).getString("w" + i, Picker.TOPICS[i][1]));
        return w;
    }

    /** 앞 영상을 튼 뒤 다시 누를 때까지 걸린 시간으로 우선순위를 고친다. 3시간이 넘으면 무시한다. */
    private void learnFromLast() {
        String last = getPreferences(MODE_PRIVATE).getString("last", "");
        if (last.isEmpty()) return;
        String[] p = last.split(",");
        int t = Integer.parseInt(p[0]);
        long sec = (System.currentTimeMillis() - Long.parseLong(p[1])) / 1000;
        if (sec < 0 || sec > 10800) return;
        getPreferences(MODE_PRIVATE).edit().putString("last", "")
            .putString("w" + t, String.valueOf(Picker.learn(weights()[t], Picker.base(t), sec))).apply();
    }

    /** 최근 300개까지만 기억한다. */
    private void remember(String id, int topic) {
        List<String> s = new ArrayList<>(seen());
        s.add(id);
        if (s.size() > 300) s = s.subList(s.size() - 300, s.size());
        getPreferences(MODE_PRIVATE).edit().putString("seen", String.join(",", s))
            .putString("last", topic + "," + System.currentTimeMillis()).apply();
    }
}
