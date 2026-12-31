package kr.moon.capsend;
import android.accessibilityservice.*; import android.content.*; import android.graphics.*; import android.graphics.drawable.GradientDrawable; import android.net.Uri; import android.os.*; import android.view.*; import android.view.accessibility.*; import android.widget.*;
import java.io.*; import java.lang.reflect.*; import java.util.*; import java.util.concurrent.Executor;
public class CapService extends AccessibilityService {
  static CapService self; static final String PKG="com.anthropic.claude";
  final Handler h=new Handler(Looper.getMainLooper()); WindowManager wm; TextView btn; WindowManager.LayoutParams lp; boolean busy; StringBuilder log=new StringBuilder(); int run; long t0; String before; AccessibilityNodeInfo ed;
  protected void onServiceConnected(){ self=this; wm=(WindowManager)getSystemService(WINDOW_SERVICE); addButton(); watch();
    try{ AccessibilityButtonController c=(AccessibilityButtonController)AccessibilityService.class.getMethod("getAccessibilityButtonController").invoke(this);
      c.registerAccessibilityButtonCallback(new AccessibilityButtonController.AccessibilityButtonCallback(){ public void onClicked(AccessibilityButtonController x){ go(); } });
    }catch(Exception e){ say("내비게이션 바 버튼 연결 실패: "+e); } }
  String lastPkg=""; long lastId=-1; android.database.ContentObserver obs;
  void watch(){ if(obs!=null) return; obs=new android.database.ContentObserver(h){ public void onChange(boolean s,Uri u){ if(on("auto",false)) check(0); } };
    getContentResolver().registerContentObserver(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI,true,obs); }
  boolean on(String k,boolean d){ return getSharedPreferences("p",0).getBoolean(k,d); }
  boolean game(){ return lastPkg.toLowerCase(Locale.ROOT).contains("geoguessr"); }
  void check(final int n){ if(checkSelfPermission("android.permission.READ_EXTERNAL_STORAGE")!=0) return; if(on("only",true)&&!game()) return; android.database.Cursor c=null; try{
      Uri base=android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI; long now=System.currentTimeMillis()/1000;
      c=getContentResolver().query(base,new String[]{"_id","_display_name","relative_path","date_added"},"date_added>?",new String[]{String.valueOf(now-8)},"_id DESC"); if(c==null) return;
      while(c.moveToNext()){ long id=c.getLong(0); String nm=String.valueOf(c.getString(1)),rp=String.valueOf(c.getString(2)); if(id<=lastId) break; if(!nm.startsWith("Screenshot")&&!rp.contains("Screenshots")) continue; if(nm.toLowerCase(Locale.ROOT).endsWith(".mp4")) continue;
        lastId=id; if(busy) return; mark(); busy=true; ed=null; log=new StringBuilder(); t0=SystemClock.uptimeMillis(); final int rid=++run; say("휴대폰 캡처 감지"); openClaude(); final Uri src=ContentUris.withAppendedId(base,id);
        h.postDelayed(new Runnable(){ public void run(){ if(run==rid&&busy) end("시간이 너무 오래 걸려 멈췄습니다"); }},45000);
        new Thread(new Runnable(){ public void run(){ copy(src,rid); }}).start(); return; }
    }catch(Exception e){ say("캡처 확인 실패: "+e); }finally{ if(c!=null) c.close(); } }
  void openClaude(){ if(on("share",false)) return; Intent i=getPackageManager().getLaunchIntentForPackage(PKG); if(i==null) return; i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_NO_ANIMATION); startActivity(i); }
  void copy(Uri src,final int id){ try{ InputStream in=getContentResolver().openInputStream(src); Bitmap bm=BitmapFactory.decodeStream(in); in.close(); if(bm==null) throw new IOException("사진을 읽지 못함"); write(bm,id); }
    catch(final Exception e){ h.post(new Runnable(){ public void run(){ if(run==id&&busy) end("캡처 읽기 실패: "+e); }}); } }
  void showBtn(){ if(btn!=null) btn.setVisibility(getSharedPreferences("p",0).getBoolean("float",true)?View.VISIBLE:View.GONE); }
  public void onInterrupt(){}
  public boolean onUnbind(Intent i){ self=null; if(obs!=null){ getContentResolver().unregisterContentObserver(obs); obs=null; } h.removeCallbacksAndMessages(null); if(btn!=null){ try{wm.removeView(btn);}catch(Exception e){} btn=null; } return super.onUnbind(i); }
  public void onAccessibilityEvent(AccessibilityEvent e){ if(e.getPackageName()==null) return; String p=e.getPackageName().toString(); if(p.equals("com.android.systemui")||p.contains("smartcapture")||p.contains("honeyboard")||p.contains("inputmethod")||p.equals(getPackageName())||p.contains("samsung.android.game")) return; lastPkg=p; }
  void addButton(){ final float den=getResources().getDisplayMetrics().density; final int s=(int)(48*den);
    btn=new TextView(this); btn.setText("캡"); btn.setTextColor(Color.WHITE); btn.setTextSize(18); btn.setGravity(Gravity.CENTER); btn.setContentDescription("캡처해서 Claude로 보내기");
    GradientDrawable g=new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(0xCC6A4BD8); btn.setBackground(g);
    lp=new WindowManager.LayoutParams(s,s,2032,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,PixelFormat.TRANSLUCENT);
    lp.gravity=Gravity.TOP|Gravity.LEFT; SharedPreferences sp=getSharedPreferences("p",0); lp.x=sp.getInt("x",(int)(8*den)); lp.y=sp.getInt("y",(int)(300*den));
    btn.setOnTouchListener(new View.OnTouchListener(){ float dx,dy; int ox,oy; boolean mv;
      public boolean onTouch(View v,MotionEvent e){ switch(e.getActionMasked()){
        case MotionEvent.ACTION_DOWN: dx=e.getRawX(); dy=e.getRawY(); ox=lp.x; oy=lp.y; mv=false; return true;
        case MotionEvent.ACTION_MOVE: float a=e.getRawX()-dx,b=e.getRawY()-dy; if(Math.hypot(a,b)>10*den) mv=true;
          if(mv){ android.util.DisplayMetrics m=getResources().getDisplayMetrics(); lp.x=Math.max(0,Math.min(m.widthPixels-s,ox+(int)a)); lp.y=Math.max(0,Math.min(m.heightPixels-s,oy+(int)b)); wm.updateViewLayout(btn,lp);} return true;
        case MotionEvent.ACTION_UP: if(mv) getSharedPreferences("p",0).edit().putInt("x",lp.x).putInt("y",lp.y).apply(); else go(); return true; } return false; }});
    wm.addView(btn,lp); showBtn(); }
  void say(String x){ log.append(String.format(Locale.ROOT,"%.1f초 ",(SystemClock.uptimeMillis()-t0)/1000f)).append(x).append('\n'); getSharedPreferences("p",0).edit().putString("log",log.toString()).apply(); }
  void end(String m){ say(m); busy=false; run++; ed=null; showBtn(); if(!m.startsWith("Claude로 보냈")) Toast.makeText(this,m,Toast.LENGTH_LONG).show(); }
  String from="";
  /** 캡처한 순간 화면에 있던 앱 */
  void mark(){ from=lastPkg; try{ AccessibilityNodeInfo r=getRootInActiveWindow(); if(r!=null&&r.getPackageName()!=null){ String p=r.getPackageName().toString(); if(!p.equals("com.android.systemui")&&!p.equals(getPackageName())) from=p; } }catch(Exception e){} }
  /** 누른 전송 버튼이 사라지거나 바뀌면 바로, 표시가 그대로여도 0.7초 뒤에는 보던 앱으로 돌아간다. */
  void back(final int k,final int id,final AccessibilityNodeInfo b,final String sent){ h.postDelayed(new Runnable(){ public void run(){ if(run!=id||!busy) return; if(root()==null){ end("Claude로 보냈습니다 (이미 다른 화면)"); return; }
      boolean gone=!b.refresh()||!b.isVisibleToUser()||!b.isEnabled()||!label(b).equals(sent); if(!gone&&k<13){ back(k+1,id,b,sent); return; }
      say(gone?"전송 확인":"전송 버튼 표시가 그대로라 시간으로 넘어감 ["+label(b)+"]"); h.postDelayed(new Runnable(){ public void run(){ if(run!=id||!busy) return; if(root()!=null) home(); end("Claude로 보냈습니다"); }},120); }},50); }
  void home(){ Intent i=getPackageManager().getLaunchIntentForPackage(from); if(i!=null){ i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_NO_ANIMATION); try{ startActivity(i); say("보던 앱으로: "+from); return; }catch(Exception e){ say("앱 열기 실패: "+e); } }
    performGlobalAction(GLOBAL_ACTION_HOME); say("홈으로 ("+from+")"); }
  void go(){ if(busy&&SystemClock.uptimeMillis()-t0<1500) return; mark(); busy=true; ed=null; log=new StringBuilder(); t0=SystemClock.uptimeMillis(); final int id=++run; btn.setVisibility(View.GONE);
    h.postDelayed(new Runnable(){ public void run(){ if(run==id&&busy) shot(); }},on("float",true)?50:0);
    h.postDelayed(new Runnable(){ public void run(){ if(run==id&&busy) end("시간이 너무 오래 걸려 멈췄습니다"); }},45000); }
  void shot(){ try{ Class<?> cb=Class.forName("android.accessibilityservice.AccessibilityService$TakeScreenshotCallback");
      Object p=Proxy.newProxyInstance(cb.getClassLoader(),new Class<?>[]{cb},new InvocationHandler(){ public Object invoke(Object o,Method m,Object[] a){ String n=m.getName();
        if(n.equals("onSuccess")) got(a[0]); else if(n.equals("onFailure")) end("화면 캡처 실패 (코드 "+a[0]+")");
        else if(n.equals("hashCode")) return System.identityHashCode(o); else if(n.equals("equals")) return o==a[0]; else if(n.equals("toString")) return "cb"; return null; }});
      Executor ex=new Executor(){ public void execute(Runnable r){ h.post(r); }};
      AccessibilityService.class.getMethod("takeScreenshot",int.class,Executor.class,cb).invoke(this,0,ex,p);
    }catch(Exception e){ end("화면 캡처를 시작하지 못했습니다: "+e); } }
  void got(final Object res){ final int id=run; final boolean share=getSharedPreferences("p",0).getBoolean("share",false); showBtn(); say("화면 찍음");
    if(!share){ Intent i=getPackageManager().getLaunchIntentForPackage(PKG); if(i==null){ end("Claude 앱을 찾지 못했습니다"); return; } i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_NO_ANIMATION); try{ startActivity(i); }catch(Exception e){ end("Claude를 열지 못했습니다: "+e); return; } }
    new Thread(new Runnable(){ public void run(){ save(res,id); }}).start(); }
  void save(Object res,final int id){ try{ Class<?> hb=Class.forName("android.hardware.HardwareBuffer"), cs=Class.forName("android.graphics.ColorSpace");
      Object buf=res.getClass().getMethod("getHardwareBuffer").invoke(res), col=res.getClass().getMethod("getColorSpace").invoke(res);
      Bitmap hw=(Bitmap)Bitmap.class.getMethod("wrapHardwareBuffer",hb,cs).invoke(null,buf,col); Bitmap bm=hw.copy(Bitmap.Config.ARGB_8888,false); hb.getMethod("close").invoke(buf);
      File out=write(bm,id); if(on("gallery",true)) gallery(out);
    }catch(final Exception e){ h.post(new Runnable(){ public void run(){ if(run==id&&busy) end("캡처 저장 실패: "+e); }}); } }
  void gallery(File f){ Uri u=null; try{ ContentValues v=new ContentValues(); v.put("_display_name","Claude_"+new java.text.SimpleDateFormat("yyyyMMdd_HHmmss",Locale.ROOT).format(new Date())+".jpg"); v.put("mime_type","image/jpeg"); v.put("relative_path","Pictures/Claude 캡처"); v.put("is_pending",1);
      u=getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI,v); if(u==null) throw new IOException("저장 자리를 만들지 못함"); OutputStream o=getContentResolver().openOutputStream(u); InputStream in=new FileInputStream(f); byte[] b=new byte[65536]; int n; while((n=in.read(b))>0) o.write(b,0,n); in.close(); o.close();
      ContentValues w=new ContentValues(); w.put("is_pending",0); getContentResolver().update(u,w,null,null);
    }catch(final Exception e){ if(u!=null) try{ getContentResolver().delete(u,null,null); }catch(Exception x){} h.post(new Runnable(){ public void run(){ say("갤러리 저장 실패: "+e); Toast.makeText(CapService.this,"갤러리에 저장하지 못했습니다",Toast.LENGTH_LONG).show(); }}); } }
  File write(Bitmap bm,final int id) throws IOException { File d=ShotProvider.dir(this); long now=System.currentTimeMillis(); File[] old=d.listFiles(); if(old!=null) for(File f:old) if(now-f.lastModified()>600000) f.delete();
      File f=new File(d,"shot_"+now+".jpg"); FileOutputStream o=new FileOutputStream(f); bm.compress(Bitmap.CompressFormat.JPEG,92,o); o.close(); final Uri u=ShotProvider.uri(f); h.post(new Runnable(){ public void run(){ if(run!=id||!busy) return; say("사진 저장"); open(u); }});
    return f; }
  void open(Uri u){ boolean share=getSharedPreferences("p",0).getBoolean("share",false); try{
      ClipData cd=new ClipData("캡처",new String[]{"image/jpeg"},new ClipData.Item(u)); Intent i;
      if(share){ i=new Intent(Intent.ACTION_SEND).setType("image/jpeg").setPackage(PKG).putExtra(Intent.EXTRA_STREAM,u); i.setClipData(cd); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); }
      else { ((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(cd); field(0,run); return; }
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); say("Claude 열기 (공유)");
      send(0,run,true);
    }catch(Exception e){ end("Claude를 열지 못했습니다: "+e); } }
  AccessibilityNodeInfo root(){ AccessibilityNodeInfo r=getRootInActiveWindow(); return r!=null&&r.getPackageName()!=null&&PKG.contentEquals(r.getPackageName())?r:null; }
  void all(AccessibilityNodeInfo n,List<AccessibilityNodeInfo> l){ if(n==null||l.size()>4000) return; l.add(n); for(int i=0;i<n.getChildCount();i++) all(n.getChild(i),l); }
  List<AccessibilityNodeInfo> nodes(){ List<AccessibilityNodeInfo> l=new ArrayList<AccessibilityNodeInfo>(); all(root(),l); return l; }
  AccessibilityNodeInfo last(AccessibilityNodeInfo n,int[] c){ if(n==null||c[0]++>4000) return null; if(n.isEditable()&&n.isVisibleToUser()) return n; for(int i=n.getChildCount()-1;i>=0;i--){ AccessibilityNodeInfo x=last(n.getChild(i),c); if(x!=null) return x; } return null; }
  AccessibilityNodeInfo edit(){ if(ed!=null&&ed.refresh()&&ed.isVisibleToUser()) return ed; ed=last(root(),new int[]{0}); return ed; }
  boolean few(AccessibilityNodeInfo n,List<AccessibilityNodeInfo> l,int max){ if(n==null) return true; if(l.size()>=max) return false; l.add(n); for(int i=n.getChildCount()-1;i>=0;i--) if(!few(n.getChild(i),l,max)) return false; return true; }
  List<AccessibilityNodeInfo> near(){ List<AccessibilityNodeInfo> best=new ArrayList<AccessibilityNodeInfo>(); AccessibilityNodeInfo p=edit(); int W=getResources().getDisplayMetrics().widthPixels; Rect r=new Rect(); for(int u=0;u<8&&p!=null;u++){ List<AccessibilityNodeInfo> l=new ArrayList<AccessibilityNodeInfo>(); if(!few(p,l,60)) break; best=l; boolean right=false; for(AccessibilityNodeInfo n:l) if(n.isClickable()&&!n.isEditable()&&n.isVisibleToUser()){ n.getBoundsInScreen(r); if(r.centerX()>W*0.8) right=true; } if(right) break; p=p.getParent(); } return best; }
  void field(final int k,final int id){ h.postDelayed(new Runnable(){ public void run(){ if(run!=id||!busy) return; AccessibilityNodeInfo e=edit();
      if(e==null){ if(k>500){ dump(); end("Claude 입력창을 찾지 못했습니다"); } else field(k+1,id); return; }
      e.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
      say("입력창 찾음"); before=rightLabel(); paste(0,id); }},k==0?0:16); }
  void paste(final int n,final int id){ h.postDelayed(new Runnable(){ public void run(){ if(run!=id||!busy) return; AccessibilityNodeInfo e2=edit(); if(n==2&&e2!=null) e2.performAction(AccessibilityNodeInfo.ACTION_CLICK); boolean ok=e2!=null&&e2.performAction(AccessibilityNodeInfo.ACTION_PASTE);
      if(!ok&&n<12){ paste(n+1,id); return; } say("붙여넣기 명령: "+(ok?"받아들임":"거절")); send(0,id,false); }},n==0?0:50); }
  AccessibilityNodeInfo sendBtn(List<AccessibilityNodeInfo> src){ int H=getResources().getDisplayMetrics().heightPixels; Rect r=new Rect(); AccessibilityNodeInfo best=null; int y=-1;
    for(AccessibilityNodeInfo n:src){ if(!n.isVisibleToUser()||n.isEditable()) continue; CharSequence c=n.getContentDescription(); if(c==null) c=n.getText(); if(c==null) continue; String t=c.toString().trim().toLowerCase(Locale.ROOT); if(t.length()>16) continue;
      if(!(t.startsWith("send")||t.contains("보내기")||t.contains("전송"))||t.contains("음성")||t.contains("voice")) continue;
      AccessibilityNodeInfo b=n; int up=0; while(b!=null&&!b.isClickable()&&up++<3) b=b.getParent(); if(b==null||!b.isClickable()) continue;
      b.getBoundsInScreen(r); if(r.top<H*0.3||r.bottom<=y) continue; y=r.bottom; best=b; } return best; }
  String label(AccessibilityNodeInfo n){ List<AccessibilityNodeInfo> l=new ArrayList<AccessibilityNodeInfo>(); all(n,l); StringBuilder b=new StringBuilder(); for(AccessibilityNodeInfo x:l){ if(x.getContentDescription()!=null) b.append(x.getContentDescription()).append(' '); if(x.getText()!=null) b.append(x.getText()).append(' '); } String t=b.toString().trim(); return t.length()>30?t.substring(0,30):t; }
  String rightLabel(){ AccessibilityNodeInfo b=rightAny(); return b==null?"(없음)":label(b)+(b.isEnabled()?"":"(꺼짐)"); }
  AccessibilityNodeInfo rightBtn(){ AccessibilityNodeInfo best=rightAny(); if(best==null||!best.isEnabled()) return null; String t=label(best).toLowerCase(Locale.ROOT); for(String w:new String[]{"음성","voice","마이크","mic","받아쓰기","dictat","녹음","대화 모드","중지","중단","stop"}) if(t.contains(w)) return null; return best; }
  AccessibilityNodeInfo rightAny(){ AccessibilityNodeInfo e=edit(); if(e==null) return null; Rect er=new Rect(),r=new Rect(); e.getBoundsInScreen(er); int W=getResources().getDisplayMetrics().widthPixels; float den=getResources().getDisplayMetrics().density; AccessibilityNodeInfo best=null; int x=-1;
    for(AccessibilityNodeInfo n:near()){ if(!n.isClickable()||n.isEditable()||!n.isVisibleToUser()) continue; n.getBoundsInScreen(r); if(r.centerX()<W*0.8||r.width()>90*den||r.height()>90*den||r.centerY()<er.top||r.centerY()>er.bottom+90*den) continue; if(r.centerX()>x){ x=r.centerX(); best=n; } }
    return best; }
  AccessibilityNodeInfo menuPaste(){ for(AccessibilityNodeInfo n:nodes()) if(n.getText()!=null){ String t=n.getText().toString().trim(); if(t.equals("붙여넣기")||t.equalsIgnoreCase("Paste")){ AccessibilityNodeInfo b=n; int up=0; while(b!=null&&!b.isClickable()&&up++<3) b=b.getParent(); if(b!=null&&b.isClickable()) return b; } } return null; }
  void send(final int k,final int id,final boolean retried){ h.postDelayed(new Runnable(){ public void run(){ if(run!=id||!busy) return; AccessibilityNodeInfo b=sendBtn(near()); if(b==null&&k>0&&k%40==0) b=sendBtn(nodes()); if(b==null){ b=rightBtn(); if(b!=null&&k<60&&rightLabel().equals(before)) b=null; if(b!=null) say("이름으로 못 찾아 오른쪽 끝 버튼 사용: ["+label(b)+"]"); }
      if(b!=null&&b.isEnabled()){ if(!getSharedPreferences("p",0).getBoolean("send",true)){ end("붙였습니다. 전송은 직접 누르세요"); return; }
        String sl=label(b); boolean ok=b.performAction(AccessibilityNodeInfo.ACTION_CLICK); if(ok&&on("back",true)&&from.length()>0&&!from.equals(PKG)){ say("전송 누름"); back(0,id,b,sl); return; } end(ok?"Claude로 보냈습니다":"전송 버튼이 눌리지 않았습니다"); return; }
      if(k==120&&!retried&&b==null){ AccessibilityNodeInfo e=edit(); if(e!=null) e.performAction(AccessibilityNodeInfo.ACTION_LONG_CLICK); say("길게 눌러 붙여넣기 메뉴 찾기");
        h.postDelayed(new Runnable(){ public void run(){ if(run!=id||!busy) return; AccessibilityNodeInfo m=menuPaste(); say("메뉴 "+(m==null?"없음":"누름")); if(m!=null) m.performAction(AccessibilityNodeInfo.ACTION_CLICK); send(1,id,true); }},700); return; }
      if(k>450){ dump(); end("전송 버튼을 찾지 못했습니다. 앱에서 기록을 복사해 Claude에게 주세요"); return; } send(k+1,id,retried); }},k==0?0:25); }
  void dump(){ Rect r=new Rect(); int c=0; say("-- 화면 아래쪽 버튼 이름 --"); int H=getResources().getDisplayMetrics().heightPixels; for(AccessibilityNodeInfo n:nodes()){ if(!n.isClickable()&&!n.isEditable()) continue; n.getBoundsInScreen(r); if(r.bottom<H*0.55||c++>25) continue; CharSequence d=n.getContentDescription(); boolean e=n.isEditable(); say((e?"[입력창]":"["+(d==null?"이름 없음":d.length()>20?d.subSequence(0,20):d)+"]")+" "+r.toShortString()+(n.isEnabled()?"":" 꺼짐")); } }
}
