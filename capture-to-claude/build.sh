# 필요한 것: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java, 서명 키 k.jks(저장소에 올리지 않음), KEYPASS 환경변수
set -e
: "${KEYPASS:?서명 키 비밀번호가 필요합니다}"
J=/usr/lib/android-sdk/platforms/android-23/android.jar; rm -rf out/*; mkdir out/c out/s
javac -nowarn -source 8 -target 8 -bootclasspath $J -d out/s stub/android/accessibilityservice/*.java 2>/dev/null
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath $J:out/s -d out/c src/kr/moon/capsend/*.java 2>&1 | grep -v -i 'warning\|JAVA_TOOL\|^Note' || true
aapt package -f -M AndroidManifest.xml -S res -I $J -F out/a.apk
cd out; dalvik-exchange --dex --output=classes.dex c
python3 - <<'P'
import zipfile,struct
s=zipfile.ZipFile('a.apk'); o=zipfile.ZipFile('b.apk','w')
for n in s.infolist():
    b=s.read(n)
    if n.filename=='res/xml/svc.xml':
        x=struct.pack('<I',0x010104f0); assert b.count(x)==1; b=b.replace(x,struct.pack('<I',0x0101060f)); y=bytes([8,0,0,0x11])+struct.pack('<I',4); assert b.count(y)==1; b=b.replace(y,bytes([8,0,0,0x11])+struct.pack('<I',0x100))
    o.writestr(n.filename,b,zipfile.ZIP_STORED if n.filename.endswith(('.arsc','.png')) else zipfile.ZIP_DEFLATED)
o.write('classes.dex','classes.dex',zipfile.ZIP_DEFLATED); o.close()
P
zipalign -f 4 b.apk d.apk
[ -f ../k.jks ] || { echo '서명 키 k.jks가 없습니다'; exit 1; } # keytool -genkeypair -keystore ../k.jks -storepass "$KEYPASS" -keypass "$KEYPASS" -alias k -keyalg RSA -keysize 2048 -validity 10000 -dname CN=capsend 2>/dev/null
apksigner sign --ks ../k.jks --ks-pass pass:"$KEYPASS" --out Claude_capture_send.apk d.apk
apksigner verify -v Claude_capture_send.apk | grep -i 'verif'
aapt dump badging Claude_capture_send.apk | grep -E 'package|sdk|target|launch|perm'; aapt dump xmltree Claude_capture_send.apk res/xml/svc.xml; aapt dump xmltree Claude_capture_send.apk AndroidManifest.xml | grep -A2 -i quer; ls -l Claude_capture_send.apk
