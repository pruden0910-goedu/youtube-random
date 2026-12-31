package kr.moon.capsend;
import android.app.Activity; import android.content.*; import android.graphics.Color; import android.os.Bundle; import android.provider.Settings; import android.view.View; import android.widget.*;
public class MainActivity extends Activity {
  TextView status, diag; SharedPreferences sp;
  protected void onCreate(Bundle b){ super.onCreate(b); sp=getSharedPreferences("p",0);
    int d=(int)(16*getResources().getDisplayMetrics().density);
    LinearLayout l=new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setPadding(d,d,d,d);
    status=t(l,"",18);
    Button s=new Button(this); s.setText("접근성 설정 열기"); l.addView(s);
    s.setOnClickListener(new View.OnClickListener(){ public void onClick(View v){ startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); }});
    up=new Button(this); up.setText("업데이트 확인"); l.addView(up); up.setOnClickListener(new View.OnClickListener(){ public void onClick(View v){ if(newer) Updater.install(MainActivity.this); else look(true); }}); look(false);
    t(l,"\n보내는 방식",16);
    RadioGroup g=new RadioGroup(this); final RadioButton r1=new RadioButton(this), r2=new RadioButton(this);
    r1.setId(1); r1.setText("붙여넣기: 보고 있던 대화방에 이어서"); r2.setId(2); r2.setText("공유: 새 대화가 열릴 수 있음");
    g.addView(r1); g.addView(r2); g.check(sp.getBoolean("share",false)?2:1); l.addView(g);
    g.setOnCheckedChangeListener(new RadioGroup.OnCheckedChangeListener(){ public void onCheckedChanged(RadioGroup x,int id){ sp.edit().putBoolean("share",id==2).apply(); }});
    CheckBox c=new CheckBox(this); c.setText("전송 버튼까지 자동으로 누르기"); c.setChecked(sp.getBoolean("send",true)); l.addView(c);
    c.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener(){ public void onCheckedChanged(CompoundButton x,boolean v){ sp.edit().putBoolean("send",v).apply(); }});
    CheckBox bk=new CheckBox(this); bk.setText("보낸 뒤 보던 앱으로 돌아가기"); bk.setChecked(sp.getBoolean("back",true)); l.addView(bk);
    bk.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener(){ public void onCheckedChanged(CompoundButton x,boolean v){ sp.edit().putBoolean("back",v).commit(); }});
    CheckBox f=new CheckBox(this); f.setText("떠 있는 '캡' 아이콘 표시 (내비게이션 바 버튼을 쓰면 꺼도 됩니다)"); f.setChecked(sp.getBoolean("float",true)); l.addView(f);
    f.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener(){ public void onCheckedChanged(CompoundButton x,boolean v){ sp.edit().putBoolean("float",v).commit(); if(CapService.self!=null) CapService.self.showBtn(); }});
    CheckBox ga=new CheckBox(this); ga.setText("캡처를 갤러리에도 저장 (Claude 캡처 앨범)"); ga.setChecked(sp.getBoolean("gallery",true)); l.addView(ga);
    ga.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener(){ public void onCheckedChanged(CompoundButton x,boolean v){ sp.edit().putBoolean("gallery",v).commit(); }});
    final CheckBox a=new CheckBox(this); a.setText("휴대폰 자체 캡처를 하면 자동으로 Claude로 보내기"); a.setChecked(sp.getBoolean("auto",false)); l.addView(a);
    a.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener(){ public void onCheckedChanged(CompoundButton x,boolean v){ sp.edit().putBoolean("auto",v).commit(); if(v&&checkSelfPermission("android.permission.READ_EXTERNAL_STORAGE")!=0) requestPermissions(new String[]{"android.permission.READ_EXTERNAL_STORAGE"},1); }});
    CheckBox o=new CheckBox(this); o.setText("    위 기능은 지오게서 화면에서만"); o.setChecked(sp.getBoolean("only",true)); l.addView(o);
    o.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener(){ public void onCheckedChanged(CompoundButton x,boolean v){ sp.edit().putBoolean("only",v).commit(); }});
    t(l,"\n쓰는 법: 다른 앱에서 보라색 '캡' 버튼을 누릅니다. 버튼은 끌어서 옮길 수 있습니다.\n\n마지막 실행 기록",15);
    diag=t(l,"",13); diag.setTextIsSelectable(true);
    Button k=new Button(this); k.setText("기록 복사"); l.addView(k);
    k.setOnClickListener(new View.OnClickListener(){ public void onClick(View v){ ((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("log",diag.getText())); Toast.makeText(MainActivity.this,"복사했습니다",Toast.LENGTH_SHORT).show(); }});
    ScrollView sv=new ScrollView(this); sv.setFitsSystemWindows(true); sv.addView(l); setContentView(sv); }
  Button up; boolean newer;
  void look(final boolean tell){ int m=0; String nm=""; try{ android.content.pm.PackageInfo i=getPackageManager().getPackageInfo(getPackageName(),0); m=i.versionCode; nm=i.versionName; }catch(Exception e){} final int me=m; final String my=nm; up.setText("업데이트 확인 (지금 "+my+"판)");
    Updater.check(this,new Updater.Done(){ public void found(int n){ if(n>me){ newer=true; up.setText("새 버전이 있습니다. 눌러서 업데이트"); } else if(tell) Toast.makeText(MainActivity.this,n<0?"확인하지 못했습니다. 인터넷 연결을 확인하세요":"최신 버전입니다",Toast.LENGTH_SHORT).show(); }}); }
  TextView t(LinearLayout l,String x,int z){ TextView v=new TextView(this); v.setText(x); v.setTextSize(z); l.addView(v); return v; }
  public void onRequestPermissionsResult(int r,String[] p,int[] g){ if(g.length==0||g[0]!=0) Toast.makeText(this,"사진 권한이 있어야 캡처를 알아챌 수 있습니다",Toast.LENGTH_LONG).show(); }
  protected void onResume(){ super.onResume(); boolean on=CapService.self!=null;
    status.setText(on?"켜져 있습니다":"꺼져 있습니다. 접근성 설정에서 '캡처해서 Claude로 보내기'를 켜야 합니다."); status.setTextColor(on?Color.rgb(0,120,60):Color.rgb(180,30,30));
    diag.setText(sp.getString("log","아직 없음")+(CapService.self!=null?"\n(직전 앱: "+CapService.self.lastPkg+", 사진 권한 "+(checkSelfPermission("android.permission.READ_EXTERNAL_STORAGE")==0?"있음":"없음")+")":"")); }
}
