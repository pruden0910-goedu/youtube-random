package kr.moon.capsend;
import android.app.Activity; import android.app.PendingIntent; import android.content.*; import android.content.pm.PackageInstaller; import android.net.Uri; import android.widget.Toast; import java.io.*; import java.net.*;
/** 앱 화면을 열었을 때만 정해진 깃허브 주소에서 새 버전을 확인한다. 보내는 정보는 없다. 서명이 다르면 안드로이드가 설치를 막는다. */
public class Updater extends BroadcastReceiver {
  static final String HOME="https://raw.githubusercontent.com/pruden0910-goedu/youtube-random/main/capture-to-claude/"; static boolean working;
  interface Done { void found(int newest); }
  static HttpURLConnection open(String f) throws IOException { HttpURLConnection c=(HttpURLConnection)new URL(HOME+f).openConnection(); c.setConnectTimeout(4000); c.setReadTimeout(8000); c.setUseCaches(false); if(c.getResponseCode()!=200){ c.disconnect(); throw new IOException("응답 "+f); } return c; }
  static void check(final Activity a,final Done d){ new Thread(new Runnable(){ public void run(){ int n=-1; try{ HttpURLConnection c=open("version.txt"); BufferedReader r=new BufferedReader(new InputStreamReader(c.getInputStream(),"UTF-8")); n=Integer.parseInt(r.readLine().trim()); r.close(); c.disconnect(); }catch(Exception e){} final int v=n; a.runOnUiThread(new Runnable(){ public void run(){ d.found(v); }}); }}).start(); }
  static void say(final Activity a,final String s){ a.runOnUiThread(new Runnable(){ public void run(){ Toast.makeText(a,s,Toast.LENGTH_LONG).show(); }}); }
  static void install(final Activity a){ try{ if(!(Boolean)a.getPackageManager().getClass().getMethod("canRequestPackageInstalls").invoke(a.getPackageManager())){ say(a,"이 앱의 설치를 허용한 뒤 업데이트를 다시 누르세요"); a.startActivity(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES",Uri.parse("package:"+a.getPackageName()))); return; } }catch(Exception e){}
    if(working) return; working=true; say(a,"새 버전을 받는 중입니다"); final Context app=a.getApplicationContext();
    new Thread(new Runnable(){ public void run(){ PackageInstaller.Session s=null; try{ HttpURLConnection c=open("capture-to-claude.apk"); PackageInstaller pi=app.getPackageManager().getPackageInstaller(); PackageInstaller.SessionParams p=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); p.setAppPackageName(app.getPackageName());
        s=pi.openSession(pi.createSession(p)); InputStream in=c.getInputStream(); OutputStream o=s.openWrite("app",0,-1); byte[] b=new byte[16384]; int n; while((n=in.read(b))>0) o.write(b,0,n); s.fsync(o); o.close(); in.close(); c.disconnect();
        s.commit(PendingIntent.getBroadcast(app,0,new Intent(app,Updater.class),PendingIntent.FLAG_UPDATE_CURRENT).getIntentSender()); s.close();
      }catch(Exception e){ if(s!=null) try{ s.abandon(); }catch(Exception x){} say(a,"새 버전을 받지 못했습니다"); } working=false; }}).start(); }
  public void onReceive(Context c,Intent i){ int st=i.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE); if(st==PackageInstaller.STATUS_PENDING_USER_ACTION){ Intent q=i.getParcelableExtra(Intent.EXTRA_INTENT); if(q!=null) c.startActivity(q.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } else if(st!=PackageInstaller.STATUS_SUCCESS&&st!=PackageInstaller.STATUS_FAILURE_ABORTED) Toast.makeText(c,"설치하지 못했습니다",Toast.LENGTH_LONG).show(); }
}
