package kr.random.youtube;

import android.app.*;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** 다른 앱을 쓰거나 화면을 꺼도 재생이 끊기지 않게 하고, 알림과 잠금 화면에 재생 버튼을 둔다. */
public class PlayService extends Service {
    /** 재생 화면이 넣어 두는 것. 모두 메인 스레드에서만 쓴다. */
    static Runnable toggle, next;
    private static boolean playing;
    private static String title = "";
    private static PlayService live;
    private MediaSession session;
    private PowerManager.WakeLock awake;

    /** 재생 상태가 바뀔 때마다 부른다. */
    static void state(boolean on, String name) {
        playing = on;
        title = name;
        if (live != null) live.show();
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public void onCreate() {
        super.onCreate();
        NotificationChannel c = new NotificationChannel("play", "재생 중", NotificationManager.IMPORTANCE_LOW);
        c.setShowBadge(false);
        getSystemService(NotificationManager.class).createNotificationChannel(c);
        awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "youtube-random:play");
        awake.setReferenceCounted(false);
        session = new MediaSession(this, "youtube-random");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { if (!playing) run(toggle); }
            @Override public void onPause() { if (playing) run(toggle); }
            @Override public void onSkipToNext() { run(next); }
        });
        session.setActive(true);
        live = this;
    }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        show();
        if (i != null && "toggle".equals(i.getAction())) run(toggle);
        if (i != null && "next".equals(i.getAction())) run(next);
        return START_NOT_STICKY;
    }

    private static void run(Runnable r) { if (r != null) r.run(); }

    private void show() {
        // 다음 영상을 여는 동안에도 휴대폰이 잠들지 않게 멈춘 뒤 1분은 깨어 있는다.
        if (playing) awake.acquire(); else awake.acquire(60000);
        session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, title).build());
        session.setPlaybackState(new PlaybackState.Builder()
            .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT)
            .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f).build());
        Notification n = new Notification.Builder(this, "play")
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(title.isEmpty() ? "유튜브 랜덤 재생" : title)
            .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE))
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOngoing(playing)
            .addAction(button(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, playing ? "일시정지" : "재생", "toggle"))
            .addAction(button(R.drawable.ic_next, "다른 영상", "next"))
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1))
            .build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(1, n);
    }

    private Notification.Action button(int icon, String name, String action) {
        PendingIntent p = PendingIntent.getService(this, 0, new Intent(this, PlayService.class).setAction(action), PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Action.Builder(Icon.createWithResource(this, icon), name, p).build();
    }

    /** 최근 앱 목록에서 앱을 밀어 없애면 재생도 끝낸다. */
    @Override public void onTaskRemoved(Intent i) { stopSelf(); }

    @Override public void onDestroy() {
        live = null;
        session.release();
        if (awake.isHeld()) awake.release();
        super.onDestroy();
    }
}
