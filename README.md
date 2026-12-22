# Copie — 프랑스어 필사 (iPad PWA)

원문을 보며 Apple Pencil로 따라 쓰는 웹앱입니다. 빌드 과정과 외부 라이브러리가 없습니다.

## 실행

    npm start     # http://localhost:8080 (이 컴퓨터에서만 접속 가능)
    npm test      # 단위 테스트

## iPad에 설치

오프라인 사용에는 HTTPS 주소가 필요합니다.

1. 이 폴더의 `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `icons/`, `src/`를
   HTTPS 정적 호스팅(GitHub Pages, Netlify, Cloudflare Pages 등)에 올립니다.
2. iPad Safari에서 주소를 열고 공유 → **홈 화면에 추가**를 누릅니다.
3. 홈 화면의 ‘필사’ 앱에서 필사를 시작합니다. (Safari 탭과 저장 공간이 다를 수 있습니다.)

화면을 맨 위에서 아래로 당겼다 놓으면 새 버전을 확인하고 다시 엽니다.

파일을 수정해 다시 올릴 때는 `sw.js`의 `VERSION`을 올려야 합니다. 앱을 완전히 종료했다가 다시 열면 적용됩니다.

## 데이터

필기, 내 글, 단어장, 기록은 기기 안(IndexedDB)에만 저장됩니다.
브라우저 데이터를 지우면 함께 사라지므로 가끔 ‘백업 파일 만들기’를 사용하세요.

## 원문과 번역

내장 시 6편과 희곡 『Cyrano de Bergerac』(에드몽 로스탕, 1897)의 장면·노래 4대목은
fr.wikisource.org의 저작권 만료 판본에서 가져왔습니다. 희곡의 지문과 화자 표시는 뺐습니다.
한국어 번역과 단어 뜻은 이 앱을 위해 새로 작성한 것이므로 학습 참고용으로 보세요.
직접 추가한 글은 자동 번역되지 않으며, 번역을 함께 입력할 수 있습니다.

## 구조

| 경로 | 역할 |
|---|---|
| `src/core/` | DOM 없는 로직: 줄바꿈, 획, 기록, 백업, PDF |
| `src/canvas.js`, `src/render.js` | 필기 입력과 페이지 그리기 |
| `src/app.js` | 화면 전환과 UI |
| `src/data/texts.js` | 내장 원문 |

`src/core/text.js`의 `MAX_CHARS`, `ROWS_PER_PAGE`를 바꾸면 페이지 구성이 달라져 기존 필기가 어긋납니다.
