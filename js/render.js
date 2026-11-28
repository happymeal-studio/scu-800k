/* =========================================================
캔버스 렌더러 — 학생증 / 티켓 앞면 / 티켓 뒷면
화면 미리보기와 저장 이미지가 같은 캔버스에서 나오므로
저장 결과물이 미리보기와 100% 동일합니다.
========================================================= */
(function () {
  const C = window.SCU_CONFIG;

  const SANS = '"Inter", "Pretendard Variable", "Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const COND = '"Oswald", "Pretendard Variable", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const HAND = '"Caveat", "Nanum Pen Script", cursive';
  const SIGN = '"Mrs Saint Delafield", "Caveat", cursive';

  const ID_SIZE = { w: 1012, h: 638 };          // 85.6 : 54
  const TICKET_SIZE = { w: 1200, h: 540, stub: 900 };
  const PHOTO = { x: 54, y: 156, w: 274, h: 350, r: 12 };

  /* ---------- 공통 유틸 ---------- */
  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function colors() {
    return {
      main: cssVar('--main-blue', '#244D80'),
      royal: cssVar('--royal-blue', '#183F6B'),
      navy: cssVar('--deep-navy', '#102A49'),
      accent: cssVar('--accent-blue', '#5199D8'),
      ice: cssVar('--ice-white', '#EAF2FA'),
      label: cssVar('--label-blue', '#8FAACD'),
      ink: cssVar('--ink', '#1A3A66')
    };
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function spacedWidth(ctx, t, sp) {
    if (!t) return 0;
    if (!sp) return ctx.measureText(t).width;
    let w = 0;
    for (const ch of t) w += ctx.measureText(ch).width + sp;
    return w - sp;
  }
  function text(ctx, t, x, y, o) {
    o = o || {};
    const sp = o.sp || 0;
    const align = o.align || 'left';
    ctx.save();
    if (o.font) ctx.font = o.font;
    if (o.color) ctx.fillStyle = o.color;
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.textBaseline = 'alphabetic';
    const w = spacedWidth(ctx, t, sp);
    if (!sp) {
      ctx.textAlign = align;
      ctx.fillText(t, x, y);
    } else {
      let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      ctx.textAlign = 'left';
      for (const ch of t) {
        ctx.fillText(ch, cx, y);
        cx += ctx.measureText(ch).width + sp;
      }
    }
    ctx.restore();
    return w;
  }
  // 최대 너비에 맞을 때까지 폰트 크기를 줄임
  function fit(ctx, t, weight, family, start, min, maxW, sp) {
    let s = start;
    ctx.save();
    for (; s > min; s -= 1) {
      ctx.font = `${weight} ${s}px ${family}`;
      if (spacedWidth(ctx, t, sp || 0) <= maxW) break;
    }
    ctx.restore();
    return s;
  }
  function ellipsize(ctx, t, maxW, sp) {
    if (spacedWidth(ctx, t, sp) <= maxW) return t;
    const a = [...t];
    while (a.length > 1 && spacedWidth(ctx, a.join('') + '…', sp) > maxW) a.pop();
    return a.join('').trimEnd() + '…';
  }
  function wrap(ctx, t, maxW) {
    const words = t.split(/\s+/);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function prep(canvas, size) {
    const ctx = canvas.getContext('2d');
    const s = canvas.width / size.w;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    ctx.imageSmoothingQuality = 'high';
    return ctx;
  }

  /* ---------- 외부 이미지(태너 일러스트·사인) ---------- */
  const assets = {};
  let onAsset = function () {};
  function loadAsset(key, src) {
    if (!src) return;
    const img = new Image();
    img.onload = function () { assets[key] = img; onAsset(); };
    img.onerror = function () { assets[key] = null; };
    img.src = src;
  }
  loadAsset('tanner', C.tanner.illustration);
  loadAsset('signature', C.tanner.signature);

  /* ---------- 사진 ---------- */
  function photoLimits(photo, fw, fh) {
    const img = photo.img;
    const base = Math.max(fw / img.naturalWidth, fh / img.naturalHeight);
    const s = base * photo.zoom;
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    return { dw, dh, mx: (dw - fw) / 2, my: (dh - fh) / 2 };
  }
  function drawPhoto(ctx, photo, fx, fy, fw, fh) {
    const L = photoLimits(photo, fw, fh);
    const ox = Math.max(-L.mx, Math.min(L.mx, photo.ox));
    const oy = Math.max(-L.my, Math.min(L.my, photo.oy));
    ctx.drawImage(photo.img, fx + (fw - L.dw) / 2 + ox, fy + (fh - L.dh) / 2 + oy, L.dw, L.dh);
  }
  function drawSilhouette(ctx, fx, fy, fw, fh) {
    ctx.fillStyle = '#C8D4E4';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#93A8C2';
    const cx = fx + fw / 2;
    ctx.beginPath();
    ctx.arc(cx, fy + fh * 0.36, fw * 0.24, 0, Math.PI * 2);
    ctx.fill();
    const top = fy + fh * 0.594;
    const bottom = fy + fh * 0.9;
    const half = fw * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx - half, bottom);
    ctx.lineTo(cx - half, top + fh * 0.09);
    ctx.bezierCurveTo(cx - half, top - fh * 0.01, cx - half * 0.55, top, cx, top);
    ctx.bezierCurveTo(cx + half * 0.55, top, cx + half, top - fh * 0.01, cx + half, top + fh * 0.09);
    ctx.lineTo(cx + half, bottom);
    ctx.closePath();
    ctx.fill();
  }
  function drawCrop(canvas, photo) {
    const ctx = prep(canvas, { w: PHOTO.w, h: PHOTO.h });
    if (photo) {
      ctx.fillStyle = '#C8D4E4';
      ctx.fillRect(0, 0, PHOTO.w, PHOTO.h);
      drawPhoto(ctx, photo, 0, 0, PHOTO.w, PHOTO.h);
    } else {
      drawSilhouette(ctx, 0, 0, PHOTO.w, PHOTO.h);
    }
  }

  /* =========================================================
  학생증
  ========================================================= */
  function drawID(canvas, d) {
    const W = ID_SIZE.w, H = ID_SIZE.h;
    const k = colors();
    const ctx = prep(canvas, ID_SIZE);
    const isStaff = C.staffAffiliations.indexOf(d.affiliation) !== -1;

    ctx.save();
    rr(ctx, 0, 0, W, H, 34);
    ctx.clip();

    // 배경 그라데이션
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, k.main);
    g.addColorStop(0.55, k.royal);
    g.addColorStop(1, k.navy);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(120, 40, 10, 120, 40, 620);
    glow.addColorStop(0, 'rgba(255,255,255,0.07)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 워터마크
    // 오른쪽 끝에서 U가 살짝만 잘리도록 우측 정렬
    text(ctx, C.school.short, W + 26, 318, { font: `800 360px ${SANS}`, color: '#FFFFFF', alpha: 0.075, align: 'right' });

    // 로고
    const lw = text(ctx, C.school.short, 55, 80, { font: `800 58px ${SANS}`, color: '#FFFFFF' });
    const dx = 55 + lw + 22;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(dx, 40, 1.5, 58);
    text(ctx, C.school.nameLines[0], dx + 24, 60, { font: `700 23px ${SANS}`, color: '#FFFFFF', sp: 1.6 });
    text(ctx, C.school.nameLines[1], dx + 24, 91, { font: `500 23px ${SANS}`, color: 'rgba(255,255,255,0.88)', sp: 1.6 });

    // 소속 뱃지
    const badge = (d.affiliation || 'Student').toUpperCase();
    ctx.font = `700 21px ${SANS}`;
    const bw = spacedWidth(ctx, badge, 2.5) + 46;
    rr(ctx, 962 - bw, 42, bw, 52, 10);
    ctx.fillStyle = k.accent;
    ctx.fill();
    text(ctx, badge, 962 - bw / 2, 76, { font: `700 21px ${SANS}`, color: '#FFFFFF', sp: 2.5, align: 'center' });

    // 사진
    ctx.save();
    rr(ctx, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, PHOTO.r);
    ctx.clip();
    if (d.photo) {
      ctx.fillStyle = '#C8D4E4';
      ctx.fillRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
      drawPhoto(ctx, d.photo, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
    } else {
      drawSilhouette(ctx, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
    }
    ctx.restore();

    // 정보
    const X = 379, MAXW = 578;
    const label = { font: `500 18px ${SANS}`, color: k.label, sp: 3.5 };
    text(ctx, 'FULL NAME', X, 204, label);
    const name = (d.name || 'YOUR NAME').toUpperCase();
    const ns = fit(ctx, name, 800, SANS, 54, 30, MAXW);
    ctx.font = `800 ${ns}px ${SANS}`;
    text(ctx, ellipsize(ctx, name, MAXW, 0), X, 266, { font: `800 ${ns}px ${SANS}`, color: '#FFFFFF' });

    text(ctx, 'MAJOR', X, 330, label);
    const major = d.major || (isStaff ? 'Department' : 'Undeclared');
    const ms = fit(ctx, major, 500, SANS, 32, 20, MAXW);
    ctx.font = `500 ${ms}px ${SANS}`;
    text(ctx, ellipsize(ctx, major, MAXW, 0), X, 378, { font: `500 ${ms}px ${SANS}`, color: '#DDE8F6' });

    text(ctx, isStaff ? 'STAFF ID' : 'STUDENT ID', X, 437, label);
    const sid = d.studentId || '0000 000 000';
    const ss = fit(ctx, sid, 500, SANS, 32, 18, 340, 1.5);
    text(ctx, sid, X, 486, { font: `500 ${ss}px ${SANS}`, color: '#DDE8F6', sp: 1.5 });

    text(ctx, isStaff ? 'SINCE' : 'CLASS OF', 755, 437, label);
    text(ctx, String(d.classOf || ''), 755, 486, { font: `500 32px ${SANS}`, color: '#DDE8F6', sp: 1.5 });

    // 하단
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(55, 545, 902, 1.5);
    text(ctx, C.school.footer, 55, 597, { font: `500 18px ${SANS}`, color: k.label, sp: 4.5 });
    text(ctx, C.school.cardType, 957, 597, { font: `500 20px ${SANS}`, color: '#C9D7EA', sp: 1.5, align: 'right' });

    ctx.restore();
  }

  /* =========================================================
  티켓 공통
  ========================================================= */
  function ticketShape(ctx, notchX) {
    const T = TICKET_SIZE;
    rr(ctx, 0, 0, T.w, T.h, 26);
    ctx.clip();
    return function cutNotches() {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(notchX, 0, 20, 0, Math.PI * 2);
      ctx.arc(notchX, T.h, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
  }
  function perforation(ctx, x, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 9]);
    ctx.beginPath();
    ctx.moveTo(x, 30);
    ctx.lineTo(x, TICKET_SIZE.h - 30);
    ctx.stroke();
    ctx.restore();
  }
  function formatSerial(n) {
    return 'No. ' + Number(n).toLocaleString('en-US') + ' / ' + C.event.total.toLocaleString('en-US');
  }

  function barcode(ctx, x, y, w, h, seed, color) {
    const rnd = seeded(seed);
    ctx.fillStyle = color;
    let cx = x;
    while (cx < x + w) {
      const bw = 1 + Math.floor(rnd() * 4);
      if (cx + bw > x + w) break;
      ctx.fillRect(cx, y, bw, h);
      cx += bw + 1 + Math.floor(rnd() * 3);
    }
  }

  /* =========================================================
  티켓 앞면
  ========================================================= */
  function drawTicketFront(canvas, d) {
    const T = TICKET_SIZE, k = colors(), t = d.ticket;
    const ctx = prep(canvas, T);
    ctx.save();
    const cut = ticketShape(ctx, T.stub);

    // 배경
    const g = ctx.createLinearGradient(0, 0, T.w, T.h);
    g.addColorStop(0, k.main);
    g.addColorStop(0.5, k.royal);
    g.addColorStop(1, k.navy);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, T.w, T.h);

    // 사선 스피드 라인
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = k.accent;
    for (let i = 0; i < 6; i++) {
      const x0 = 380 + i * 70;
      ctx.beginPath();
      ctx.moveTo(x0, T.h);
      ctx.lineTo(x0 + 26 + i * 4, T.h);
      ctx.lineTo(x0 + 26 + i * 4 + 260, 0);
      ctx.lineTo(x0 + 260, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 대형 등번호
    ctx.save();
    ctx.font = `700 520px ${COND}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = assets.tanner ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.08)';
    ctx.fillText(C.tanner.number, 690, 470);
    ctx.lineWidth = assets.tanner ? 3 : 4;
    ctx.strokeStyle = assets.tanner ? 'rgba(81,153,216,0.35)' : 'rgba(81,153,216,0.6)';
    ctx.strokeText(C.tanner.number, 690, 470);
    ctx.restore();

    // 일러스트
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, T.stub, 413);
    ctx.clip();
    if (assets.tanner) {
      const img = assets.tanner;
      const h = T.h * 1.02;
      const w = img.naturalWidth * (h / img.naturalHeight);
      ctx.drawImage(img, 690 - w / 2, T.h - h, w, h);
    }
    ctx.restore();

    // 텍스트 가독성용 페이드
    const fade = ctx.createLinearGradient(0, 0, 640, 0);
    fade.addColorStop(0, 'rgba(16,42,73,0.55)');
    fade.addColorStop(0.7, 'rgba(16,42,73,0.25)');
    fade.addColorStop(1, 'rgba(16,42,73,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 640, T.h);

    // 헤더
    const X = 52;
    const hw = text(ctx, C.school.name.toUpperCase(), X, 62, { font: `600 15px ${SANS}`, color: 'rgba(234,242,250,0.9)', sp: 3 });
    text(ctx, '·  SCU ATHLETICS', X + hw + 14, 62, { font: `600 15px ${SANS}`, color: k.accent, sp: 3 });
    ctx.fillStyle = 'rgba(234,242,250,0.18)';
    ctx.fillRect(X, 80, 420, 1.5);

    text(ctx, C.school.team.toUpperCase(), X, 128, { font: `600 26px ${COND}`, color: k.accent, sp: 7 });
    ctx.save();
    ctx.translate(X, 212);
    ctx.transform(1, 0, -0.12, 1, 0, 0);
    text(ctx, 'GAME DAY', 0, 0, { font: `700 92px ${COND}`, color: '#FFFFFF', sp: 1 });
    ctx.restore();
    text(ctx, C.tanner.name.toUpperCase(), X, 284, { font: `700 58px ${COND}`, color: '#FFFFFF', sp: 1.5 });
    text(ctx, `${C.tanner.position.toUpperCase()}  ·  #${C.tanner.number}`, X, 320, { font: `600 18px ${SANS}`, color: k.accent, sp: 4 });

    // 에디션 뱃지
    ctx.font = `700 14px ${SANS}`;
    const e1 = C.event.edition;
    const e1w = spacedWidth(ctx, e1, 2) + 32;
    rr(ctx, X, 342, e1w, 34, 17);
    ctx.fillStyle = k.accent;
    ctx.fill();
    text(ctx, e1, X + e1w / 2, 364, { font: `700 14px ${SANS}`, color: '#FFFFFF', sp: 2, align: 'center' });
    const e2 = 'LIMITED EDITION';
    const e2w = spacedWidth(ctx, e2, 2) + 32;
    rr(ctx, X + e1w + 10, 342, e2w, 34, 17);
    ctx.strokeStyle = 'rgba(234,242,250,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, e2, X + e1w + 10 + e2w / 2, 364, { font: `700 14px ${SANS}`, color: '#FFFFFF', sp: 2, align: 'center' });

    // 하단 정보 밴드
    ctx.fillStyle = 'rgba(16,42,73,0.88)';
    ctx.fillRect(0, 412, T.stub, T.h - 412);
    ctx.fillStyle = k.accent;
    ctx.fillRect(0, 412, T.stub, 2);
    const lab = { font: `500 13px ${SANS}`, color: k.label, sp: 3 };
    text(ctx, 'TICKET HOLDER', X, 452, lab);
    const holder = (d.name || 'YOUR NAME').toUpperCase();
    const hs = fit(ctx, holder, 700, SANS, 30, 18, 330);
    ctx.font = `700 ${hs}px ${SANS}`;
    text(ctx, ellipsize(ctx, holder, 330, 0), X, 496, { font: `700 ${hs}px ${SANS}`, color: '#FFFFFF' });
    const cols = [['SECTION', t.section, 430], ['ROW', t.row, 590], ['SEAT', t.seat, 720]];
    cols.forEach(function (c) {
      text(ctx, c[0], c[2], 452, lab);
      text(ctx, String(c[1]), c[2], 498, { font: `600 36px ${COND}`, color: '#FFFFFF', sp: 1 });
    });

    // 스텁
    const sg = ctx.createLinearGradient(T.stub, 0, T.w, T.h);
    sg.addColorStop(0, k.main);
    sg.addColorStop(1, k.royal);
    ctx.fillStyle = sg;
    ctx.fillRect(T.stub, 0, T.w - T.stub, T.h);
    perforation(ctx, T.stub, 'rgba(234,242,250,0.45)');
    const SC = T.stub + (T.w - T.stub) / 2;
    text(ctx, 'ADMIT ONE', SC, 86, { font: `700 38px ${COND}`, color: '#FFFFFF', sp: 4, align: 'center' });
    text(ctx, 'SCU PANTHERS · GAME DAY', SC, 114, { font: `600 12px ${SANS}`, color: k.accent, sp: 2, align: 'center' });
    ctx.fillStyle = 'rgba(234,242,250,0.18)';
    ctx.fillRect(T.stub + 36, 136, T.w - T.stub - 72, 1.5);
    [['SEC', t.section, SC - 82], ['ROW', t.row, SC], ['SEAT', t.seat, SC + 82]].forEach(function (c) {
      text(ctx, c[0], c[2], 168, { font: `500 12px ${SANS}`, color: k.label, sp: 2.5, align: 'center' });
      text(ctx, String(c[1]), c[2], 204, { font: `600 28px ${COND}`, color: '#FFFFFF', align: 'center' });
    });
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, T.stub + 34, 232, T.w - T.stub - 68, 118, 8);
    ctx.fill();
    barcode(ctx, T.stub + 48, 244, T.w - T.stub - 96, 94, t.serial, k.navy);
    text(ctx, formatSerial(t.serial), SC, 378, { font: `500 13px ${SANS}`, color: 'rgba(234,242,250,0.85)', sp: 1.2, align: 'center' });
    text(ctx, C.event.label, SC, 462, { font: `700 66px ${COND}`, color: '#FFFFFF', sp: 2, align: 'center' });
    text(ctx, 'LIMITED EDITION', SC, 490, { font: `600 12px ${SANS}`, color: k.accent, sp: 3, align: 'center' });

    // 얇은 외곽선
    rr(ctx, 1, 1, T.w - 2, T.h - 2, 26);
    ctx.strokeStyle = 'rgba(234,242,250,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    cut();
    ctx.restore();
  }

  /* =========================================================
  티켓 뒷면 — 태너의 손편지
  (실물처럼 뒤집었을 때 스텁이 왼쪽에 오도록 배치)
  ========================================================= */
  function drawTicketBack(canvas, d) {
    const T = TICKET_SIZE, k = colors(), t = d.ticket;
    const STUB = T.w - T.stub; // 300
    const ctx = prep(canvas, T);
    ctx.save();
    const cut = ticketShape(ctx, STUB);

    const g = ctx.createLinearGradient(0, 0, T.w, T.h);
    g.addColorStop(0, '#F3F7FC');
    g.addColorStop(1, k.ice);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, T.w, T.h);

    // 워터마크 19
    text(ctx, C.tanner.number, 1010, 500, { font: `700 470px ${COND}`, color: k.main, alpha: 0.05, align: 'center' });

    // 스텁 영역
    ctx.fillStyle = 'rgba(36,77,128,0.06)';
    ctx.fillRect(0, 0, STUB, T.h);
    perforation(ctx, STUB, 'rgba(36,77,128,0.35)');

    // 손글씨 19 + 동그라미
    ctx.save();
    ctx.translate(STUB / 2, 236);
    ctx.rotate(-0.06);
    text(ctx, C.tanner.number, 0, 44, { font: `700 128px ${HAND}`, color: k.ink, align: 'center' });
    ctx.strokeStyle = k.ink;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(2, 4, 96, 72, -0.12, 0.25, Math.PI * 2 + 0.05);
    ctx.stroke();
    ctx.restore();
    text(ctx, 'SCU PANTHERS', STUB / 2, 96, { font: `700 13px ${SANS}`, color: k.main, sp: 3, align: 'center' });
    text(ctx, C.tanner.position.toUpperCase(), STUB / 2, 118, { font: `500 12px ${SANS}`, color: 'rgba(36,77,128,0.7)', sp: 3, align: 'center' });
    text(ctx, formatSerial(t.serial), STUB / 2, 420, { font: `500 13px ${SANS}`, color: 'rgba(16,42,73,0.7)', sp: 1, align: 'center' });
    text(ctx, `SEC ${t.section} · ROW ${t.row} · SEAT ${t.seat}`, STUB / 2, 444, { font: `500 12px ${SANS}`, color: 'rgba(16,42,73,0.55)', sp: 1.5, align: 'center' });

    // 본문
    const X = STUB + 56, MAXW = T.w - X - 64;
    text(ctx, `SCU PANTHERS  ·  #${C.tanner.number}  ·  ${C.event.edition}`, X, 66, { font: `600 13px ${SANS}`, color: k.main, sp: 3 });
    ctx.fillStyle = 'rgba(36,77,128,0.18)';
    ctx.fillRect(X, 84, MAXW, 1.5);

    ctx.save();
    ctx.translate(X, 150);
    ctx.rotate(-0.015);
    const to = 'To. ' + (d.name || 'you');
    const ts = fit(ctx, to, 700, HAND, 46, 28, MAXW);
    text(ctx, to, 0, 0, { font: `700 ${ts}px ${HAND}`, color: k.ink });
    ctx.restore();

    const msg = C.messages[t.messageIndex % C.messages.length] || '';
    let size = 58, lines;
    for (; size >= 36; size -= 2) {
      ctx.font = `600 ${size}px ${HAND}`;
      lines = wrap(ctx, msg, MAXW);
      if (lines.length <= 3) break;
    }
    ctx.save();
    ctx.translate(X + 6, 232);
    ctx.rotate(-0.02);
    lines.forEach(function (ln, i) {
      text(ctx, ln, 0, i * (size * 1.12), { font: `600 ${size}px ${HAND}`, color: k.ink });
    });
    ctx.restore();

    // 사인
    const sx = T.w - 70;
    let sigW = 330;
    if (assets.signature) {
      const img = assets.signature;
      const h = 120;
      const w = Math.min(340, img.naturalWidth * (h / img.naturalHeight));
      ctx.drawImage(img, sx - w, 360, w, w * (img.naturalHeight / img.naturalWidth));
      sigW = w;
    } else {
      ctx.save();
      ctx.translate(sx, 440);
      ctx.rotate(-0.06);
      sigW = text(ctx, C.tanner.signatureText, 0, 0, { font: `400 92px ${SIGN}`, color: k.ink, align: 'right' });
      ctx.strokeStyle = k.ink;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-330, 22);
      ctx.bezierCurveTo(-220, 8, -110, 30, 10, 12);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(sx + 6, 508);
    ctx.rotate(-0.08);
    text(ctx, '#' + C.tanner.number, 0, 0, { font: `700 40px ${HAND}`, color: k.accent, align: 'right' });
    ctx.restore();

    text(ctx, C.event.thanks, X, 506, { font: `600 13px ${SANS}`, color: 'rgba(36,77,128,0.7)', sp: 3 });

    rr(ctx, 1, 1, T.w - 2, T.h - 2, 26);
    ctx.strokeStyle = 'rgba(36,77,128,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    cut();
    ctx.restore();
  }

  /* ---------- 폰트 로딩 (캔버스는 웹폰트 로드 후 다시 그려야 함) ---------- */
  function preloadFonts(sample) {
    const specs = [
      `800 40px ${SANS}`, `700 40px ${SANS}`, `600 40px ${SANS}`, `500 40px ${SANS}`,
      `700 40px ${COND}`, `600 40px ${COND}`,
      `700 40px ${HAND}`, `600 40px ${HAND}`, `400 40px ${SIGN}`
    ];
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(specs.map(function (s) {
      return document.fonts.load(s, sample || 'ABC abc 123 가나다').catch(function () {});
    }));
  }

  window.SCURender = {
    ID_SIZE, TICKET_SIZE, PHOTO,
    drawID, drawCrop, drawTicketFront, drawTicketBack,
    photoLimits, preloadFonts,
    setOnAsset: function (fn) { onAsset = fn; }
  };
})();
