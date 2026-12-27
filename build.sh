#!/bin/bash
# 사용: SDK=/안드로이드SDK경로 ./build.sh  (build-tools 35.0.0, platforms android-35 필요)
set -euo pipefail
cd "$(dirname "$0")"; BT=$SDK/build-tools/35.0.0; JAR=$SDK/platforms/android-35/android.jar
# 저장소를 옮기며 빌드 번호가 1부터 다시 시작해서, 앞서 설치한 5보다 커지게 10을 더한다.
N=$((${GITHUB_RUN_NUMBER:-1} + 10))
rm -rf out; mkdir -p out/classes
# 깃허브에는 파일을 한곳에 올리므로 여기서 폴더로 나눈다.
if [ -f MainActivity.java ]; then
  mkdir -p src/kr/random/youtube res/drawable assets
  mv *.java src/kr/random/youtube/; mv icon.xml ic_*.xml res/drawable/; mv player.js assets/
fi
$BT/aapt2 compile --dir res -o out/res.zip
$BT/aapt2 link -I $JAR --manifest AndroidManifest.xml --version-code "$N" --version-name "$N" -A assets --java out/gen -o out/raw.apk out/res.zip
javac -encoding UTF-8 --release 11 -cp $JAR -d out/classes src/kr/random/youtube/*.java out/gen/kr/random/youtube/R.java
$BT/d8 --min-api 26 --lib $JAR --output out $(find out/classes -name '*.class')
(cd out && zip -q raw.apk classes.dex)
$BT/zipalign -f 4 out/raw.apk out/aligned.apk
[ -f key.jks ] || keytool -genkeypair -keystore key.jks -storepass android -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname CN=youtube-random
$BT/apksigner sign --ks key.jks --ks-pass pass:android --out out/youtube-random.apk out/aligned.apk
$BT/apksigner verify out/youtube-random.apk && ls -l out/youtube-random.apk
