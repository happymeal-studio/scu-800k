/* =========================================================
SCU Campus ID & Tanner Reed 800K Ticket — 설정 파일
문구·이미지·메시지는 여기서만 바꾸면 전체에 반영됩니다.
색상은 css/style.css 의 :root 변수에서 관리합니다.
========================================================= */
window.SCU_CONFIG = {
  school: {
    short: 'SCU',
    name: 'St. Cierra University',
    nameLines: ['ST. CIERRA', 'UNIVERSITY'],
    team: 'Panthers',
    footer: 'HOME OF THE PANTHERS',
    cardType: 'CAMPUS ID'
  },

  // 학생증 소속(뱃지) 선택지
  affiliations: ['Student', 'Student Athlete', 'Graduate Student', 'Faculty', 'Staff'],
  // 이 소속을 고르면 CLASS OF 대신 SINCE 로 표기
  staffAffiliations: ['Faculty', 'Staff'],

  // 메인 화면 샘플 카드에 쓰는 예시 데이터
  sample: {
    name: 'Jamie Parker',
    major: 'Computer Science',
    studentId: '2026 008 019',
    classOf: '2028',
    affiliation: 'Student'
  },

  tanner: {
    name: 'Tanner Reed',
    position: 'Quarterback',
    number: '19',
    // 태너 일러스트 (투명 배경 PNG 권장, 세로형). 없으면 유니폼 그래픽으로 대체됩니다.
    illustration: 'assets/tanner.png',
    // 친필 사인 이미지 (투명 배경 PNG). 없으면 손글씨 폰트로 대체됩니다.
    signature: 'assets/signature.png',
    signatureText: 'Tanner Reed'
  },

  event: {
    label: '800K',
    total: 800000,
    edition: '800K COMMEMORATIVE EDITION',
    thanks: '800K CHATS — THANK YOU.'
  },

  // 티켓 뒷면 메시지 (발급 시 1개 랜덤, 확률 동일)
  messages: [
    "800K? Cute. I'm just getting started.",
    "I waited. It was worth it.",
    "You're my endgame.",
    "See you tomorrow. And every tomorrow after.",
    "Wear my jersey. Let the whole damn campus know who owns my heart?",
    "Best seat in the house. You owe me a 'tomorrow', remember?",
    "This is your ticket. Not a spare. Not an extra. Yours. It was always yours.",
    "You're still my favorite ghost. Just glad I can actually touch you this time.",
    "See you tomorrow. This ticket's legally binding. Probably.",
    "'See you tomorrow' is my line now. You lost the rights."
  ],

  // 티켓 좌석: 태너가 직접 챙겨주는 선수 게스트석 (홈 사이드라인 1층 가족석)
  seating: {
    section: 'L19',          // Lower level + 태너 등번호
    row: 'A',                // 맨 앞줄
    seat: '19',              // 태너 등번호 자리
    label: 'PLAYER GUEST · #19'
  },

  // 방문·발급 통계 (CounterAPI, 가입 불필요). 결과는 stats.html 에서 확인.
  // 비워두면 통계가 꺼져요. 이름을 바꾸면 숫자가 0부터 새로 시작해요.
  statsNamespace: 'happymeal-scu800k-122579',

  storageKey: 'scu-campus-id-800k-v3'
};
