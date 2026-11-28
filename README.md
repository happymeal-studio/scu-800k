# SCU Campus ID & Tanner Reed 800K Ticket

St. Cierra University 학생증 메이커 + 태너 리드 800K 기념 한정판 경기 티켓 (정적 웹, GitHub Pages용)

## 배포
1. 이 폴더 전체를 GitHub 저장소에 올림
2. Settings → Pages → Branch: main / (root) → Save
3. `https://<계정>.github.io/<저장소>/` 로 접속

## 로컬 테스트
`index.html`을 더블클릭(file://)하면 이미지 저장이 막힐 수 있음 → 로컬 서버로 열 것
```
python3 -m http.server 8000   # → http://localhost:8000
```

## 교체 포인트
| 무엇 | 어디 |
|---|---|
| 태너 일러스트 | `assets/tanner.png` (투명 배경 세로형 PNG, 높이 1100px 이상 권장). 없으면 유니폼 그래픽 |
| 친필 사인 | `assets/signature.png` (투명 배경 PNG). 없으면 손글씨 폰트 |
| 티켓 뒷면 메시지 8종 | `js/config.js` → `messages` (현재 임시 문구) |
| 학교명·소속·문구 | `js/config.js` |
| 색상 | `css/style.css` → `:root` 변수 (카드 이미지에도 자동 반영) |
| 카드 레이아웃 | `js/render.js` (drawID / drawTicketFront / drawTicketBack) |

## 구조
- 카드는 전부 `<canvas>`로 그림 → 미리보기 = 저장 이미지 (학생증 2024×1276, 티켓 2400×1080 PNG)
- 사진은 브라우저 안에서 축소·처리, 서버 전송 없음. 입력값·발급 정보는 localStorage에 보존
- 티켓 좌석·시리얼·메시지는 최초 발급 시 1회 배정 후 고정
- iOS·카카오톡 등 인앱 브라우저: 저장 버튼 → 이미지 팝업(길게 눌러 저장 / 공유 시트)

