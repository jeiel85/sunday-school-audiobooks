# 말씀 그림책

주일학교 설교를 가족이 함께 듣는 짧은 오디오 그림책으로 엮었습니다. 제목, 성경 본문, 주제로 검색하고 각 이야기의 주소를 공유할 수 있습니다.

## 설교 추가 방법

1. 영문 소문자와 숫자, 붙임표로 고유한 ID를 정합니다. <code>books/ID/</code> 폴더에 공개용 표지 <code>cover.jpg</code>와 영상 <code>story.mp4</code>를 넣습니다.
2. 소리만 듣기가 필요하면 <code>story.mp3</code>를, 한 장씩 넘겨 보는 완성본이 있으면 <code>story.html</code>을 추가합니다. HTML은 별도 리소스 없이 열리는 신뢰할 수 있는 파일만 사용합니다.
3. [목록](books/catalog.json)의 첫 항목을 복사해 원하는 순서에 넣습니다. id, title, passage, topic, seconds는 각각 폴더명, 제목, 본문, 주제, 재생 시간(초)입니다. question은 아이와 나눌 질문입니다. audio와 interactive는 MP3와 HTML이 있을 때만 true로 지정합니다.
4. 프로젝트 루트에서 <code>python -m http.server 8000 --bind 127.0.0.1</code>을 실행하고 브라우저에서 로컬 서버의 8000번 포트를 열어 검색과 재생을 확인합니다.
5. 공개할 파일만 지정해 스테이징한 뒤 <code>node scripts/check-public.mjs</code>를 실행합니다. 검사에는 Node.js와 FFmpeg의 ffprobe가 필요합니다. 파일 이름과 목록, MP3·MP4의 메타데이터, 일부 로컬 경로와 인증정보 패턴을 검사합니다. 그림·음성·자막 내용 및 미디어 메타데이터의 개인정보와 공개 권한은 별도로 확인합니다. 원본 대본과 개인 환경 설정은 올리지 않습니다.

## 구조와 배포

정적 콘텐츠가 중심인 작은 사이트라 빌드 도구나 데이터베이스 없이 브라우저의 ES 모듈을 사용하는 MVC 구조를 택했습니다. 목록 수정과 화면 변경을 분리하여 설교를 추가할 때 화면 코드를 수정할 필요가 없습니다.

- 모델인 src/catalog.js가 목록을 읽고 검색합니다.
- 뷰인 index.html, src/view.js, src/style.css가 카드와 재생 화면을 표시합니다.
- 컨트롤러인 src/app.js가 주소와 검색 입력에 따라 표시할 내용을 결정합니다.
- GitHub Pages가 main 브랜치의 루트를 게시합니다. <code>#book/ID</code> 주소로 각 그림책을 바로 열 수 있습니다.

동화 낭독에는 한국어 합성 음성을 사용했습니다.
