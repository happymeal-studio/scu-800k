(function () {
  const C = window.SCU_CONFIG;
  const R = window.SCURender;
  const $ = function (s) { return document.querySelector(s); };
  const $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  const SCALE = 2; // 저장 이미지 배율 (학생증 2024×1276, 티켓 2400×1080)

  /* ---------- 통계 (GoatCounter, config.js > goatcounter) ---------- */
  // 방문(페이지뷰)은 스크립트가 자동 집계, 발급·저장은 아래 track()으로 이벤트 집계
  const pending = [];
  if (C.goatcounter) {
    const gs = document.createElement('script');
    gs.async = true;
    gs.src = 'https://gc.zgo.at/count.js';
    gs.setAttribute('data-goatcounter', 'https://' + C.goatcounter + '.goatcounter.com/count');
    gs.onload = function () { while (pending.length) send(pending.shift()); };
    document.head.appendChild(gs);
  }
  const TITLES = {
    'issue-id': '학생증 발급', 'open-ticket': '티켓 열기',
    'save-id': '학생증 저장', 'save-front': '티켓 앞면 저장', 'save-back': '티켓 뒷면 저장'
  };
  function send(name) {
    try { window.goatcounter.count({ path: name, title: TITLES[name] || name, event: true }); } catch (e) { /* 무시 */ }
  }
  function track(name) {
    if (!C.goatcounter) return;
    if (window.goatcounter && window.goatcounter.count) send(name); else pending.push(name);
  }


  const state = {
    name: '', major: '', classOf: '2028', affiliation: 'Student', studentId: '',
    photo: null,      // { img, zoom, ox, oy }
    photoSrc: null,   // 축소된 dataURL (localStorage 보존용)
    ticket: null,     // { section, row, seat, serial, messageIndex }
    issued: false
  };

  /* ---------- 캔버스 준비 ---------- */
  function sizeCanvas(el, size) { el.width = size.w * SCALE; el.height = size.h * SCALE; }
  const cv = {
    hero: $('#heroCard'), preview: $('#idPreview'), issued: $('#idIssued'),
    crop: $('#cropCanvas'), front: $('#ticketFront'), back: $('#ticketBack')
  };
  [cv.hero, cv.preview, cv.issued].forEach(function (c) { sizeCanvas(c, R.ID_SIZE); });
  [cv.front, cv.back].forEach(function (c) { sizeCanvas(c, R.TICKET_SIZE); });
  sizeCanvas(cv.crop, { w: R.PHOTO.w, h: R.PHOTO.h });

  /* ---------- 렌더 ---------- */
  function idData() {
    return {
      name: state.name.trim(), major: state.major.trim(), classOf: state.classOf,
      affiliation: state.affiliation, studentId: state.studentId.trim(), photo: state.photo
    };
  }
  let raf = 0;
  function render() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      R.drawID(cv.hero, Object.assign({}, C.sample, { photo: null }));
      const d = idData();
      R.drawID(cv.preview, d);
      R.drawID(cv.issued, d);
      R.drawCrop(cv.crop, state.photo);
      if (state.ticket) {
        const td = { name: d.name, ticket: state.ticket };
        R.drawTicketFront(cv.front, td);
        R.drawTicketBack(cv.back, td);
      }
    });
  }
  R.setOnAsset(render);
  if (document.fonts) {
    document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', render);
    document.fonts.ready.then(render);
  }
  function loadFontsFor() {
    const sample = [state.name, state.major, 'ABC abc 0123 To.'].join(' ');
    R.preloadFonts(sample).then(render);
  }

  /* ---------- 저장/복원 ---------- */
  function persist() {
    const data = {
      name: state.name, major: state.major, classOf: state.classOf, affiliation: state.affiliation,
      studentId: state.studentId, ticket: state.ticket, issued: state.issued,
      photoT: state.photo ? { zoom: state.photo.zoom, ox: state.photo.ox, oy: state.photo.oy } : null
    };
    try {
      localStorage.setItem(C.storageKey, JSON.stringify(Object.assign({ photoSrc: state.photoSrc }, data)));
    } catch (e) {
      try { localStorage.setItem(C.storageKey, JSON.stringify(data)); } catch (e2) { /* 저장 불가 환경 */ }
    }
  }
  function restore() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(C.storageKey) || 'null'); } catch (e) { data = null; }
    if (!data) return;
    ['name', 'major', 'classOf', 'affiliation', 'studentId', 'ticket', 'issued'].forEach(function (k) {
      if (data[k] != null) state[k] = data[k];
    });
    if (data.photoSrc) {
      const img = new Image();
      img.onload = function () {
        const t = data.photoT || { zoom: 1, ox: 0, oy: 0 };
        state.photo = { img: img, zoom: t.zoom, ox: t.ox, oy: t.oy };
        state.photoSrc = data.photoSrc;
        syncPhotoUI();
        render();
      };
      img.src = data.photoSrc;
    }
  }

  /* ---------- 폼 ---------- */
  const f = {
    name: $('#fName'), major: $('#fMajor'), classOf: $('#fClass'), affiliation: $('#fAff'),
    studentId: $('#fId'), file: $('#fPhoto'), zoom: $('#fZoom')
  };
  C.affiliations.forEach(function (a) {
    const o = document.createElement('option');
    o.value = a; o.textContent = a;
    f.affiliation.appendChild(o);
  });
  const nowY = new Date().getFullYear();
  for (let y = nowY + 6; y >= nowY - 15; y--) {
    const o = document.createElement('option');
    o.value = String(y); o.textContent = String(y);
    f.classOf.appendChild(o);
  }
  function genId() {
    const r = function () { return String(Math.floor(Math.random() * 1000)).padStart(3, '0'); };
    return nowY + ' ' + r() + ' ' + r();
  }
  function isStaff() { return C.staffAffiliations.indexOf(state.affiliation) !== -1; }
  function syncLabels() {
    $('#lClass').textContent = isStaff() ? 'Since' : 'Class of';
    $('#lId').textContent = isStaff() ? 'Staff ID' : 'Student ID';
  }
  function fillForm() {
    f.name.value = state.name;
    f.major.value = state.major;
    f.classOf.value = state.classOf;
    f.affiliation.value = state.affiliation;
    f.studentId.value = state.studentId;
    syncLabels();
  }
  ['name', 'major', 'studentId'].forEach(function (k) {
    f[k].addEventListener('input', function () { state[k] = f[k].value; render(); persist(); loadFontsFor(); });
  });
  ['classOf', 'affiliation'].forEach(function (k) {
    f[k].addEventListener('change', function () { state[k] = f[k].value; syncLabels(); render(); persist(); });
  });
  $('#btnGenId').addEventListener('click', function () {
    state.studentId = genId(); f.studentId.value = state.studentId; render(); persist();
  });

  /* ---------- 사진 ---------- */
  function syncPhotoUI() {
    const has = !!state.photo;
    $('#photoEdit').hidden = !has;
    $('#photoEmpty').hidden = has;
    if (has) f.zoom.value = state.photo.zoom;
  }
  function clampPhoto() {
    if (!state.photo) return;
    const L = R.photoLimits(state.photo, R.PHOTO.w, R.PHOTO.h);
    state.photo.ox = Math.max(-L.mx, Math.min(L.mx, state.photo.ox));
    state.photo.oy = Math.max(-L.my, Math.min(L.my, state.photo.oy));
  }
  f.file.addEventListener('change', function () {
    const file = f.file.files && f.file.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('이미지 파일만 올릴 수 있어요.'); return; }
    const url = URL.createObjectURL(file);
    const src = new Image();
    src.onload = function () {
      // 브라우저 안에서 축소 (외부 서버 전송 없음)
      const max = 1200;
      const s = Math.min(1, max / Math.max(src.naturalWidth, src.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(src.naturalWidth * s);
      c.height = Math.round(src.naturalHeight * s);
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const dataUrl = file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
      const img = new Image();
      img.onload = function () {
        state.photo = { img: img, zoom: 1, ox: 0, oy: 0 };
        state.photoSrc = dataUrl;
        syncPhotoUI(); render(); persist();
      };
      img.src = dataUrl;
    };
    src.onerror = function () { URL.revokeObjectURL(url); toast('이미지를 불러오지 못했어요. 다른 파일로 시도해 주세요.'); };
    src.src = url;
    f.file.value = '';
  });
  f.zoom.addEventListener('input', function () {
    if (!state.photo) return;
    state.photo.zoom = parseFloat(f.zoom.value);
    clampPhoto(); render();
  });
  f.zoom.addEventListener('change', persist);
  $('#btnPhotoRemove').addEventListener('click', function () {
    state.photo = null; state.photoSrc = null; syncPhotoUI(); render(); persist();
  });
  $('#btnPhotoReset').addEventListener('click', function () {
    if (!state.photo) return;
    state.photo.zoom = 1; state.photo.ox = 0; state.photo.oy = 0;
    f.zoom.value = 1; render(); persist();
  });
  // 드래그로 위치 조정
  (function () {
    let drag = null;
    cv.crop.addEventListener('pointerdown', function (e) {
      if (!state.photo) return;
      drag = { x: e.clientX, y: e.clientY, ox: state.photo.ox, oy: state.photo.oy };
      cv.crop.setPointerCapture(e.pointerId);
      cv.crop.classList.add('dragging');
    });
    cv.crop.addEventListener('pointermove', function (e) {
      if (!drag || !state.photo) return;
      const k = R.PHOTO.w / cv.crop.clientWidth;
      state.photo.ox = drag.ox + (e.clientX - drag.x) * k;
      state.photo.oy = drag.oy + (e.clientY - drag.y) * k;
      clampPhoto(); render();
    });
    function end() { if (drag) { drag = null; cv.crop.classList.remove('dragging'); persist(); } }
    cv.crop.addEventListener('pointerup', end);
    cv.crop.addEventListener('pointercancel', end);
    cv.crop.addEventListener('wheel', function (e) {
      if (!state.photo) return;
      e.preventDefault();
      state.photo.zoom = Math.max(1, Math.min(3, state.photo.zoom - e.deltaY * 0.0015));
      f.zoom.value = state.photo.zoom;
      clampPhoto(); render(); persist();
    }, { passive: false });
  })();

  /* ---------- 단계 이동 ---------- */
  const stepIndex = { home: 0, form: 1, issued: 2, ticket: 3 };
  function show(step) {
    $$('.step').forEach(function (s) { s.classList.toggle('active', s.dataset.step === step); });
    $$('.stepper li').forEach(function (li, i) {
      li.classList.toggle('done', i < stepIndex[step] - 1);
      li.classList.toggle('current', i === stepIndex[step] - 1);
    });
    $('.stepper').hidden = step === 'home';
    window.scrollTo(0, 0);
    if (step === 'issued') playIssue();
    if (step === 'ticket') playTicket();
  }
  function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function playIssue() {
    replay($('#issuedCardWrap'), 'anim-issue');
    const inv = $('#invite');
    inv.classList.remove('show');
    setTimeout(function () { inv.classList.add('show'); }, 1100);
  }
  function playTicket() {
    $('#flip').classList.remove('is-flipped');
    syncFlipLabel();
    replay($('#ticketStage'), 'anim-ticket');
  }

  function issue() {
    if (!state.name.trim()) {
      toast('이름(Full Name)을 입력해 주세요.');
      f.name.focus();
      return;
    }
    if (!state.studentId.trim()) { state.studentId = genId(); f.studentId.value = state.studentId; }
    if (!state.ticket) {
      // 선수 게스트석 최고 자리로 고정 (config.js > seating)
      state.ticket = {
        section: C.seating.section,
        row: C.seating.row,
        seat: C.seating.seat,
        serial: 1 + Math.floor(Math.random() * C.event.total),
        messageIndex: Math.floor(Math.random() * C.messages.length)
      };
    }
    if (!state.issued) track('issue-id');
    state.issued = true;
    persist(); render();
    show('issued');
  }

  $('#btnStart').addEventListener('click', function () { show(state.issued ? 'issued' : 'form'); });
  $('#btnBackHome').addEventListener('click', function () { show('home'); });
  $('#btnIssue').addEventListener('click', issue);
  $('#btnEdit').addEventListener('click', function () { show('form'); });
  $('#btnToTicket').addEventListener('click', function () { track('open-ticket'); show('ticket'); });
  $('#btnBackId').addEventListener('click', function () { show('issued'); });
  $('#idForm').addEventListener('submit', function (e) { e.preventDefault(); issue(); });

  /* ---------- 티켓 뒤집기 ---------- */
  const flip = $('#flip');
  function syncFlipLabel() {
    const back = flip.classList.contains('is-flipped');
    $('#faceLabel').textContent = back ? 'BACK · 뒷면' : 'FRONT · 앞면';
  }
  function toggleFlip() { flip.classList.toggle('is-flipped'); syncFlipLabel(); }
  flip.addEventListener('click', toggleFlip);
  flip.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlip(); }
  });

  /* ---------- 이미지 저장 ---------- */
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER|DaumApps|everytimeApp|Twitter/i.test(ua);
  // iframe(미리보기·임베드) 안에서는 직접 다운로드가 막히는 경우가 많아 팝업 방식 사용
  const framed = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  function safe(s) { return (s || 'SCU').replace(/[^\w가-힣]+/g, '_').replace(/^_|_$/g, '') || 'SCU'; }
  function fileName(kind) {
    const n = safe(state.name);
    if (kind === 'id') return 'SCU_CampusID_' + n + '.png';
    if (kind === 'front') return 'Tanner800K_Ticket_Front_' + n + '.png';
    return 'Tanner800K_Ticket_Back_' + n + '.png';
  }
  function saveImage(kind) {
    render();
    requestAnimationFrame(function () {
      const canvas = kind === 'id' ? cv.issued : kind === 'front' ? cv.front : cv.back;
      const name = fileName(kind);
      canvas.toBlob(function (blob) {
        if (!blob) { toast('이미지를 만들지 못했어요.'); return; }
        if (isIOS || inApp || framed) { openSaveModal(canvas, blob, name); return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast('이미지를 저장했어요.');
      }, 'image/png');
    });
  }
  const modal = $('#saveModal');
  let pendingFile = null;
  function openSaveModal(canvas, blob, name) {
    $('#saveImg').src = canvas.toDataURL('image/png');
    pendingFile = new File([blob], name, { type: 'image/png' });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [pendingFile] }));
    $('#btnShare').hidden = !canShare;
    $('#saveHint').textContent = framed && !isIOS
      ? '이미지를 우클릭(모바일은 길게 눌러) 저장하세요.'
      : inApp
      ? '앱 내 브라우저에서는 저장이 안 될 수 있어요. 이미지를 길게 눌러 저장하거나, 사파리·크롬으로 열어 주세요.'
      : '이미지를 길게 눌러 ‘사진에 저장’을 선택하세요.';
    modal.hidden = false;
    document.body.classList.add('modal-open');
  }
  function closeModal() { modal.hidden = true; document.body.classList.remove('modal-open'); }
  $('#btnShare').addEventListener('click', function () {
    if (!pendingFile) return;
    navigator.share({ files: [pendingFile] }).catch(function () {});
  });
  $('#btnCloseModal').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  $$('[data-save]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      track('save-' + b.dataset.save);
      saveImage(b.dataset.save);
    });
  });

  /* ---------- 토스트 ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- 시작 ---------- */
  restore();
  if (!state.studentId) state.studentId = genId();
  fillForm();
  syncPhotoUI();
  if (state.issued) $('#btnStart').textContent = '내 학생증 이어서 보기';
  show('home');
  render();
  loadFontsFor();
})();
