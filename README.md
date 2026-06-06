# 거리 측정 앱

OpenStreetMap Nominatim API를 사용해 실제 장소명을 조회하고, 두 지점 사이의 거리를 계산하는 정적 웹앱입니다.

## 실행 방법

1. 로컬에서 확인하려면 간단한 정적 서버를 실행합니다.
   - Python: `python -m http.server 3000`
   - 또는 VS Code Live Server 사용
2. 브라우저에서 `http://localhost:3000`으로 접속합니다.

## Netlify 배포

1. Netlify에 이 폴더를 연결합니다.
2. 배포 명령은 비워 두고, Publish directory를 현재 폴더로 설정합니다.
3. 배포가 완료되면 웹앱 URL로 바로 접속할 수 있습니다.
