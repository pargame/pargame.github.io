# pargame.github.io

개인 기술 블로그 및 개발 아카이브입니다.
GitHub Pages와 GitHub Actions를 통해 자동 빌드 및 배포됩니다.

## 저장소 설명

구조와 디자인 규칙, 배포, 새 글을 더하는 법은 `docs/site.json` 한 곳에 있습니다. 사람은 같은 내용으로 만든 `docs/site.html`을 브라우저로 열어 눌러 보고, AI는 독뷰의 `tree.mjs`로 목차와 필요한 블록만 읽습니다.

```bash
node <독뷰 폴더>/tree.mjs docs/site.json              # 목차
node <독뷰 폴더>/tree.mjs docs/site.json <블록 id>    # 그 블록만
node <독뷰 폴더>/build.mjs docs/site.json .           # 고친 뒤 HTML 다시 만들기
```

## 실행

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 스타일 검사, 빌드, 포스트 렌더링 검사
```

## 라이선스

사이트 소스 코드는 [MIT License](LICENSE)를 따릅니다. 글과 이미지 등 콘텐츠는 MIT 라이선스에 포함되지 않으며, 저작권자의 허락 없이 사용할 수 없습니다([LICENSE-CONTENT](LICENSE-CONTENT)).
