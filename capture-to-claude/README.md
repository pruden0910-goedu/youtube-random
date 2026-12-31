# 캡처해서 Claude로 보내기

휴대폰 화면을 캡처해 Claude 앱에 붙여 넣고 보내기까지 자동으로 하는 안드로이드 앱입니다.

- 설치 파일: `capture-to-claude.apk`
- 앱은 화면을 열 때 `version.txt`의 숫자를 자기 빌드 번호(versionCode)와 비교하고, 더 크면 업데이트 버튼을 보여 줍니다.
- 새 판을 올릴 때: `AndroidManifest.xml`의 versionCode를 올리고 `KEYPASS=... bash build.sh`로 만든 뒤, 설치 파일과 `version.txt`를 함께 바꿉니다. 커밋 제목에 `[skip ci]`를 붙이면 유튜브 앱 빌드는 돌지 않습니다.
- 서명 키(`k.jks`)는 이 저장소에 없습니다. 같은 키로 서명해야 기존 앱 위에 설치됩니다.
