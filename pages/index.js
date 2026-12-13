import Head from 'next/head';
import { useEffect, useRef, useState } from 'react';

const HEAD = { en: 'Happy Birthday', hi: 'जन्मदिन की हार्दिक शुभकामनाएँ', mr: 'वाढदिवसाच्या हार्दिक शुभेच्छा' };
const CAP = {
  en: { warm: ['Wishing you a very happy birthday, {n}! May this year bring you good health, joy and everything you hope for.', 'Happy Birthday, {n}! Thank you for everything you do. Have a wonderful day.'],
        formal: ['Heartfelt birthday greetings to {n}. Wishing you good health, happiness and continued success in the year ahead.'],
        short: ['Happy Birthday, {n}! Wishing you a wonderful year ahead.'] },
  hi: { warm: ['{n} जी को जन्मदिन की हार्दिक शुभकामनाएँ! आपका जीवन खुशियों और सफलता से भरा रहे।'],
        formal: ['{n} जी को जन्मदिवस की हार्दिक बधाई एवं शुभकामनाएँ। ईश्वर आपको स्वस्थ और दीर्घायु रखे।'],
        short: ['{n} जी, जन्मदिन मुबारक!'] },
  mr: { warm: ['{n} यांना वाढदिवसाच्या हार्दिक शुभेच्छा! तुमचे जीवन आनंद आणि यशाने भरून जावो.'],
        formal: ['{n} यांना वाढदिवसानिमित्त हार्दिक शुभेच्छा. आपणास उत्तम आरोग्य आणि दीर्घायुष्य लाभो.'],
        short: ['{n}, वाढदिवसाच्या हार्दिक शुभेच्छा!'] },
};


let T = { leader: '', title: '', c1: '#1f6f54', c2: '#0e3b2d' };
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const shrink = (file, max) => new Promise((res) => {
  const fr = new FileReader();
  fr.onload = () => {
    const i = new Image();
    i.onload = () => {
      const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
      c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      res(c.toDataURL(/png|webp/.test(file.type) ? 'image/png' : 'image/jpeg', 0.88));
    };
    i.src = fr.result;
  };
  fr.readAsDataURL(file);
});

function wrap(x, t, w) {
  const out = [];
  for (const para of t.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (x.measureText(test).width > w && line) { out.push(line); line = word; } else line = test;
    }
    out.push(line);
  }
  return out;
}
function circleImg(x, img, cx, cy, r) {
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip();
  const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
  x.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  x.restore();
}
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
// The photo fills the whole poster; colour gradients keep the text readable.
// keeps the zoomed photo covering the whole poster while it is dragged
function clampAdj(a, im, H) {
  const W = 1080, k = Math.max(W / im.width, H / im.height) * a.z, iw = im.width * k, ih = im.height * k;
  const ex = Math.max(0, (iw - W) / 2), dy = Math.min(0, H - ih);
  return { z: a.z, x: Math.max(-ex, Math.min(ex, a.x)), y: Math.max(0.88 * dy, Math.min(-0.12 * dy, a.y)) };
}
function fullBleed(x, im, W, H, c2, adj = { z: 1, x: 0, y: 0 }) {
  const a = clampAdj(adj, im, H), k = Math.max(W / im.width, H / im.height) * a.z, iw = im.width * k, ih = im.height * k;
  x.drawImage(im, (W - iw) / 2 + a.x, (H - ih) * 0.12 + a.y, iw, ih);
  const b = x.createLinearGradient(0, H * 0.4, 0, H);
  b.addColorStop(0, hexA(c2, 0)); b.addColorStop(0.55, hexA(c2, 0.88)); b.addColorStop(1, hexA(c2, 1));
  x.fillStyle = b; x.fillRect(0, H * 0.4, W, H * 0.6);
  const t = x.createLinearGradient(0, 0, 0, H * 0.24);
  t.addColorStop(0, 'rgba(0,0,0,.45)'); t.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = t; x.fillRect(0, 0, W, H * 0.24);
}
function silhouette(x, cx, cy, r) {
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.fillStyle = 'rgba(255,255,255,.3)';
  x.beginPath(); x.arc(cx, cy - r * 0.18, r * 0.3, 0, 7); x.fill();
  x.beginPath(); x.ellipse(cx, cy + r * 0.78, r * 0.62, r * 0.48, 0, 0, 7); x.fill(); x.restore();
}
function isCut(im) { // true when a photo has a transparent background (a cut-out)
  if (im._cut !== undefined) return im._cut;
  let r = false;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, 16, 16);
    const d = g.getImageData(0, 0, 16, 16).data;
    r = d[3] < 40 && d[63] < 40;
  } catch (e) {}
  im._cut = r; return r;
}
function disc(x, img, cx, cy, r, letter, ring) {
  if (img) circleImg(x, img, cx, cy, r);
  else {
    x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    if (letter === '?') silhouette(x, cx, cy, r);
    else { x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `700 ${r}px Inter,sans-serif`; x.fillText(letter, cx, cy + r * 0.35); }
  }
  x.strokeStyle = '#fff'; x.lineWidth = ring; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
}

const BAL = ['#ff5d73', '#ffc145', '#5ad1c9', '#8e7dff'];
const STYLES = {
  simple: { pre() {}, post() {} },
  midnight: {
    pre(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#16202e'); g.addColorStop(1, '#05080a');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,255,255,.05)';
      [[-200, 380], [150, 520], [520, 300]].forEach(([a, w]) => { x.beginPath(); x.moveTo(a + W * 0.5, 0); x.lineTo(a + W * 0.5 + w, 0); x.lineTo(a + w - 300, H); x.lineTo(a - 300, H); x.fill(); });
    },
    post(x, W, H) { x.fillStyle = T.c1; x.fillRect(0, H - 176, W, 6); },
  },
  mandala: {
    pre(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.c1); g.addColorStop(1, T.c2);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W / 2, H * 0.4); x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 3;
      for (let r = 250; r < 760; r += 70) { x.setLineDash([16, 20]); x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
      x.setLineDash([]); x.lineWidth = 2;
      for (let i = 0; i < 48; i++) { x.rotate(Math.PI / 24); x.beginPath(); x.moveTo(230, 0); x.lineTo(430, 0); x.stroke(); }
      x.restore();
    },
    post() {},
  },
  modern: {
    pre(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, T.c1); g.addColorStop(1, T.c2);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.arc(W * 0.95, H * 0.05, W * 0.45, 0, 7); x.fill();
      x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.arc(W * 0.02, H * 0.8, W * 0.4, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 2;
      [235, 305].forEach((rr) => { x.beginPath(); x.arc(W / 2, H * 0.4, rr, 0, 7); x.stroke(); });
    },
    post() {},
  },
  celebration: {
    pre(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, T.c1); g.addColorStop(1, T.c2);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const rg = x.createRadialGradient(W / 2, H * 0.4, 40, W / 2, H * 0.4, W * 0.75);
      rg.addColorStop(0, 'rgba(255,255,255,.3)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = rg; x.fillRect(0, 0, W, H);
      let sd = 11; const rn = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      const cols = ['#ffffff', '#ffd479', '#ffb3c1', '#b8e6ff'];
      for (let i = 0; i < 46; i++) { x.save(); x.translate(rn() * W, rn() * H); x.rotate(rn() * 6); x.fillStyle = cols[i % 4]; x.globalAlpha = 0.55; x.fillRect(0, 0, 9 + rn() * 10, 5 + rn() * 6); x.restore(); }
      x.globalAlpha = 1;
    },
    post() {},
  },
  classic: {
    pre(x, W, H) {
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, T.c2); g.addColorStop(1, '#05080a');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W / 2, H * 0.4);
      for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = 'rgba(231,196,106,.07)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -H); x.lineTo(90, -H); x.fill(); }
      x.restore();
    },
    post(x, W, H) {
      x.strokeStyle = '#e7c46a'; x.lineWidth = 6; x.strokeRect(26, 26, W - 52, H - 52);
      x.lineWidth = 2; x.strokeRect(44, 44, W - 88, H - 88);
      x.fillStyle = '#e7c46a';
      [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 12, 0, 7); x.fill(); });
    },
  },
};
// Campaign-banner layout: framed photo, banner text, leader inset, big name, organisation footer.
function paintPolitical(cv, s) {
  const W = 1080, H = s.fmt, tpl = s.tpl, lang = s.lang, dev = lang !== 'en';
  T = tpl; cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const body = dev ? '"Noto Sans Devanagari",Inter,sans-serif' : 'Inter,sans-serif';
  const disp = dev ? '"Yatra One","Noto Sans Devanagari",Inter,sans-serif' : '"Anton",Inter,sans-serif';
  const g = x.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, tpl.c1); g.addColorStop(1, tpl.c2);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rg = x.createRadialGradient(W / 2, H * 0.3, 20, W / 2, H * 0.3, W * 0.8);
  rg.addColorStop(0, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = rg; x.fillRect(0, 0, W, H);
  [['rgba(255,255,255,.16)', 0], ['rgba(0,0,0,.14)', 60]].forEach(([c, o]) => {
    x.fillStyle = c; x.beginPath(); x.moveTo(0, H * 0.6 + o);
    x.bezierCurveTo(W * 0.3, H * 0.5 + o, W * 0.6, H * 0.72 + o, W, H * 0.56 + o);
    x.lineTo(W, H * 0.56 + o + 90); x.bezierCurveTo(W * 0.6, H * 0.72 + o + 90, W * 0.3, H * 0.5 + o + 90, 0, H * 0.6 + o + 90); x.fill();
  });

  const hasPhoto = !!s.personImg, cut = hasPhoto && isCut(s.personImg);
  const pw = W * 0.64, ph = H * (hasPhoto ? (H < 1200 ? 0.45 : 0.5) : (H < 1200 ? 0.4 : 0.46)), px = (W - pw) / 2, py = H * 0.13;
  if (cut) {
    const im = s.personImg, by = py + ph, k = Math.min((by - H * 0.09) / im.height, (W * 0.95) / im.width) * s.adj.z, w = im.width * k, h = im.height * k;
    x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(W / 2 + s.adj.x, by - h * 0.5 + s.adj.y, Math.min(w, h) * 0.55, 0, 7); x.fill();
    x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 36; x.drawImage(im, (W - w) / 2 + s.adj.x, by - h + s.adj.y, w, h); x.restore();
  } else if (hasPhoto) {
    fullBleed(x, s.personImg, W, H, tpl.c2, s.adj);
  } else {
    x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.arc(W / 2, H * 0.3, W * 0.13, 0, 7); x.fill();
    x.beginPath(); x.ellipse(W / 2, H * 0.55, W * 0.3, H * 0.16, 0, 0, 7); x.fill();
  }

  if (tpl.tag) {
    const ts = 34; x.font = `700 ${ts}px ${body}`;
    const lines = wrap(x, tpl.tag, W * 0.36 - 40).slice(0, 3), bh = lines.length * ts * 1.3 + 30;
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(36, H * 0.035, W * 0.36, bh, 16); x.fill();
    x.fillStyle = tpl.c2; x.textAlign = 'center';
    lines.forEach((l, i) => x.fillText(l, 36 + W * 0.18, H * 0.035 + 16 + ts + i * ts * 1.3));
  }
  const ls = W * 0.2, lx = W - 36 - ls, ly = H * 0.035;
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(lx - 6, ly - 6, ls + 12, ls + 12, 18); x.fill();
  x.save(); x.beginPath(); x.roundRect(lx, ly, ls, ls, 14); x.clip();
  if (s.leaderImg) { const im = s.leaderImg, k = Math.max(ls / im.width, ls / im.height); x.drawImage(im, lx + (ls - im.width * k) / 2, ly, im.width * k, im.height * k); }
  else { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(lx, ly, ls, ls); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `700 ${ls * 0.5}px Inter,sans-serif`; x.fillText((tpl.leader[0] || '•').toUpperCase(), lx + ls / 2, ly + ls * 0.68); }
  x.restore();

  const name = (dev ? s.name.trim() : s.name.trim().toUpperCase()) || '…';
  let ns = 130; x.textAlign = 'center';
  do { x.font = `400 ${ns}px ${disp}`; ns -= 4; } while (x.measureText(name).width > W - 90 && ns > 64);
  const nsz = ns + 4, nl = x.measureText(name).width > W - 90 ? wrap(x, name, W - 90) : [name], ny = py + ph + nsz * (hasPhoto ? 0.25 : 0.9);
  nl.forEach((l, i) => { const yy = ny + i * nsz * 1.05; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = tpl.c2; x.strokeText(l, W / 2, yy); x.fillStyle = '#fff'; x.fillText(l, W / 2, yy); });
  const gy = ny + (nl.length - 1) * nsz * 1.05 + 70;
  x.font = `${dev ? 400 : 700} 52px ${dev ? disp : body}`; x.fillStyle = '#ffd479'; x.fillText(EVENTS[s.event].head[lang], W / 2, gy);

  const ftH = Math.max(120, H * 0.085), top = gy + 30, avail = H - ftH - 24 - top;
  let sz = 34, lines2 = [];
  for (; sz >= 22; sz -= 2) { x.font = `500 ${sz}px ${body}`; lines2 = wrap(x, s.cap.trim(), W - 160); if (lines2.length * sz * 1.4 <= avail) break; }
  x.fillStyle = '#fff'; lines2.forEach((l, i) => x.fillText(l, W / 2, top + sz + i * sz * 1.4));

  x.fillStyle = tpl.c2; x.fillRect(0, H - ftH, W, ftH);
  x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, H - ftH, W, 5);
  const wish = (s.event === 'condolence' ? { en: 'In remembrance', hi: 'श्रद्धांजलि सहित', mr: 'श्रद्धांजली सहित' } : { en: 'With best wishes', hi: 'शुभेच्छुक', mr: 'शुभेच्छुक' })[lang];
  x.font = `700 24px ${body}`; const tw = x.measureText(wish).width + 36;
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(30, H - ftH - 20, tw, 40, 20); x.fill();
  x.fillStyle = tpl.c2; x.fillText(wish, 30 + tw / 2, H - ftH + 6);
  const ft = tpl.title || tpl.leader || 'Your organisation here';
  let fz = 38; x.fillStyle = '#fff';
  do { x.font = `700 ${fz}px ${body}`; fz -= 2; } while (x.measureText(ft).width > W - 80 && fz > 20);
  x.fillText(ft, W / 2, H - ftH / 2 + 22);
}

function paint(cv, s) {
  if (s.look === 'political') return paintPolitical(cv, s);
  const W = 1080, H = s.fmt; T = s.tpl; const imgs = { person: s.personImg, leader: s.leaderImg };
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), lang = s.lang, dev = lang !== 'en';
  const ff = dev ? '"Noto Sans Devanagari",Inter,sans-serif' : 'Inter,sans-serif';
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, T.c1); g.addColorStop(1, T.c2);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  let seed = (s.name.length + 7) * 9301;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 46; i++) { x.globalAlpha = 0.1 + rnd() * 0.22; x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd() * W, rnd() * H, 4 + rnd() * 16, 0, 7); x.fill(); }
  STYLES[s.look].pre(x, W, H);
  if (imgs.person) { fullBleed(x, imgs.person, W, H, T.c2, s.adj); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 16; }
  x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = '#fff';

  const fs = dev ? 68 : 84;
  x.font = `700 ${fs}px ${ff}`;
  wrap(x, EVENTS[s.event].head[lang], W - 160).forEach((l, i) => x.fillText(l, W / 2, H * 0.075 + fs + i * fs * 1.25));

  const name = s.name.trim(), cy = H * 0.4, r = 165;
  if (!imgs.person) disc(x, imgs.person, W / 2, cy, r, (name[0] || '?').toUpperCase(), 10);

  let ns = 66;
  x.fillStyle = '#fff';
  do { x.font = `700 ${ns}px ${ff}`; ns -= 2; } while (x.measureText(name).width > W - 120 && ns > 30);
  const ny = cy + r + 88;
  x.fillText(name, W / 2, ny);

  const top = ny + 50, avail = H - 200 - top, cap = s.cap.trim();
  let sz = 40, lines = [];
  for (; sz >= 24; sz -= 2) { x.font = `500 ${sz}px ${ff}`; lines = wrap(x, cap, W - 200); if (lines.length * sz * 1.4 <= avail) break; }
  x.globalAlpha = 0.95;
  lines.forEach((l, i) => x.fillText(l, W / 2, top + sz + i * sz * 1.4));
  x.globalAlpha = 1;

  x.shadowBlur = 0; x.shadowColor = 'transparent';
  x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, H - 170, W, 170);
  disc(x, imgs.leader, 110, H - 85, 54, (T.leader[0] || '•').toUpperCase(), 5);
  x.textAlign = 'left'; x.fillStyle = '#fff';
  x.font = '700 38px Inter,"Noto Sans Devanagari",sans-serif';
  x.fillText(T.leader || 'Your name here', 190, H - 85);
  x.globalAlpha = 0.85; x.font = '500 26px Inter,"Noto Sans Devanagari",sans-serif';
  x.fillText(T.title || 'Your title or party line', 190, H - 45);
  x.globalAlpha = 1;
  STYLES[s.look].post(x, W, H);
}


const E = (label, nameLabel, head, warm, short) => ({
  label, nameLabel, head,
  cap: { en: { warm: [warm[0]], short: [short[0]] }, hi: { warm: [warm[1]], short: [short[1]] }, mr: { warm: [warm[2]], short: [short[2]] } },
});
const EVENTS = {
  birthday: { label: 'Birthday', nameLabel: 'Person’s name', head: HEAD, cap: CAP },
  anniversary: E('Anniversary', 'Couple’s names',
    { en: 'Happy Anniversary', hi: 'विवाह वर्षगांठ की हार्दिक शुभकामनाएँ', mr: 'लग्नाच्या वाढदिवसाच्या हार्दिक शुभेच्छा' },
    ['Wishing {n} a lifetime of love and happiness together. Happy Anniversary!', '{n} को विवाह वर्षगांठ की हार्दिक शुभकामनाएँ। आपका साथ सदा बना रहे।', '{n} यांना लग्नाच्या वाढदिवसाच्या हार्दिक शुभेच्छा! तुमची साथ सदैव राहो.'],
    ['Happy Anniversary, {n}!', '{n}, वर्षगांठ मुबारक!', '{n}, लग्नाच्या वाढदिवसाच्या शुभेच्छा!']),
  festival: E('Festival', 'Festival name',
    { en: 'Festival Greetings', hi: 'पर्व की हार्दिक शुभकामनाएँ', mr: 'सणाच्या हार्दिक शुभेच्छा' },
    ['Warm wishes to you and your family on {n}. May this festival bring joy, peace and prosperity.', '{n} के पावन पर्व पर आपको और आपके परिवार को हार्दिक शुभकामनाएँ। यह पर्व सुख और समृद्धि लाए।', '{n} निमित्त आपणास आणि आपल्या कुटुंबास हार्दिक शुभेच्छा! हा सण सुख आणि समृद्धी घेऊन येवो.'],
    ['Happy {n}!', '{n} की शुभकामनाएँ!', '{n} च्या हार्दिक शुभेच्छा!']),
  congratulations: E('Congratulations', 'Person’s name',
    { en: 'Congratulations', hi: 'हार्दिक बधाई', mr: 'हार्दिक अभिनंदन' },
    ['Congratulations on this wonderful achievement, {n}. Your hard work truly shows.', '{n} जी को इस उपलब्धि पर हार्दिक बधाई। आपकी मेहनत रंग लाई है।', '{n} यांचे या यशाबद्दल हार्दिक अभिनंदन! तुमच्या मेहनतीचे चीज झाले.'],
    ['Congratulations, {n}!', '{n} जी को बधाई!', '{n}, हार्दिक अभिनंदन!']),
  condolence: E('Condolence', 'Name of the person',
    { en: 'With Deepest Condolences', hi: 'भावपूर्ण श्रद्धांजलि', mr: 'भावपूर्ण श्रद्धांजली' },
    ['We are deeply saddened by the passing of {n}. Our thoughts are with the family in this difficult time.', '{n} जी के निधन का समाचार अत्यंत दुःखद है। इस कठिन समय में हम परिवार के साथ हैं।', '{n} यांच्या निधनाची बातमी अत्यंत दुःखद आहे. या कठीण काळात आम्ही कुटुंबासोबत आहोत.'],
    ['Rest in peace, {n}.', '{n} जी को विनम्र श्रद्धांजलि।', '{n} यांना भावपूर्ण श्रद्धांजली.']),
  thanks: E('Thank you', 'Name (optional)',
    { en: 'Thank You', hi: 'हृदय से धन्यवाद', mr: 'मनःपूर्वक धन्यवाद' },
    ['Thank you, {n}, for your support and trust. We are truly grateful.', '{n} जी, आपके सहयोग और विश्वास के लिए हृदय से धन्यवाद।', '{n}, तुमच्या सहकार्याबद्दल आणि विश्वासाबद्दल मनःपूर्वक धन्यवाद.'],
    ['Thank you, {n}!', '{n} जी, धन्यवाद!', '{n}, धन्यवाद!']),
};
const PRESETS = [['Saffron', '#ff9a2e', '#c2410c'], ['Navy', '#1e3a8a', '#0b1b4d'], ['Green', '#1f6f54', '#0e3b2d'], ['Maroon', '#9b1c31', '#4a0d18'], ['Teal', '#0f766e', '#064e46']];
const LOOKS = [
  ['political', 'Political', 'linear-gradient(135deg,#ff9a2e,#d9480f)'],
  ['midnight', 'Midnight', 'linear-gradient(135deg,#1e293b,#05080a)'],
  ['mandala', 'Mandala', 'linear-gradient(135deg,#d97706,#7c2d12)'],
  ['modern', 'Modern', 'linear-gradient(135deg,#1f6f54,#0e3b2d)'],
  ['classic', 'Classic', 'linear-gradient(135deg,#1b2a2f,#e7c46a)'],
  ['celebration', 'Celebration', 'linear-gradient(135deg,#2a6f8f,#ffd479)'],
  ['simple', 'Simple', 'linear-gradient(135deg,#334155,#0f172a)'],
];

export default function Home() {
  const cvRef = useRef(null);
  const [tab, setTab] = useState(1);
  const [tpl, setTpl] = useState({ leader: '', title: '', tag: '', c1: '#1f6f54', c2: '#0e3b2d', photo: null });
  const [name, setName] = useState('');
  const [cap, setCap] = useState('');
  const [auto, setAuto] = useState(true); // true while the caption is auto-filled and untouched
  const [lang, setLang] = useState('en');
  const [tone, setTone] = useState('warm');
  const [event, setEvent] = useState('birthday');
  const [look, setLook] = useState('political');
  const [fmt, setFmt] = useState(1080);
  const [personImg, setPersonImg] = useState(null);
  const [leaderImg, setLeaderImg] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [fontsTick, setFontsTick] = useState(0);
  const [adj, setAdj] = useState({ z: 1, x: 0, y: 0 });
  const [ov, setOv] = useState(null); // colours set by the prompt, for this poster only
  const [idea, setIdea] = useState('');
  const [dbusy, setDbusy] = useState(false);
  const drag = useRef(null);

  const fill = (l = lang, t = tone, n = name, ev = event) => {
    const c = EVENTS[ev].cap[l], a = c[t] || c.warm;
    setCap(a[Math.floor(Math.random() * a.length)].replace('{n}', n.trim() || '…'));
    setAuto(true);
  };

  useEffect(() => {
    try {
      const t = JSON.parse(localStorage.getItem('pm1') || '{}');
      setTpl((o) => ({ ...o, ...t }));
      if (t.photo) load(t.photo).then(setLeaderImg);
    } catch (e) {}
    setReady(true);
    setCanShare(!!navigator.canShare);
    fill('en', 'warm', '');
    Promise.all(['500 30px Inter', '700 30px Inter', '500 30px "Noto Sans Devanagari"', '700 30px "Noto Sans Devanagari"', '400 30px "Yatra One"', '400 30px Anton'].map((f) => document.fonts.load(f, 'अA')))
      .then(() => setFontsTick(1)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem('pm1', JSON.stringify(tpl)); } catch (e) { setMsg('Could not save the template here (storage is full or blocked).'); }
  }, [tpl, ready]);
  useEffect(() => {
    if (cvRef.current) paint(cvRef.current, { tpl: ov ? { ...tpl, ...ov } : tpl, name, cap, lang, look, fmt, personImg, leaderImg, event, adj });
  }, [tpl, ov, name, cap, lang, look, fmt, personImg, leaderImg, event, adj, fontsTick]);

  const upd = (k, v) => setTpl((o) => ({ ...o, [k]: v }));
  const onName = (e) => { const v = e.target.value; setName(v); if (auto) fill(lang, tone, v); };
  const onPerson = async (e) => { const f = e.target.files[0]; if (!f) return; setAdj({ z: 1, x: 0, y: 0 }); setPersonImg(await load(await shrink(f, 1600))); };
  const onLeader = async (e) => { const f = e.target.files[0]; if (!f) return; const d = await shrink(f, 400); upd('photo', d); setLeaderImg(await load(d)); };
  const exportTpl = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(tpl)], { type: 'application/json' }));
    a.download = 'poster-template.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const importTpl = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = async () => {
      try {
        const t = JSON.parse(String(rd.result));
        if (typeof t !== 'object' || !t.c1) throw new Error('bad');
        setTpl((o) => ({ ...o, ...t }));
        setLeaderImg(t.photo ? await load(t.photo) : null);
        setMsg('Template imported.');
      } catch (err) { setMsg('That file is not a template.'); }
    };
    rd.readAsText(f); e.target.value = '';
  };
  const onEvent = (e) => {
    const v = e.target.value;
    setEvent(v);
    if (v === 'condolence' && look === 'celebration') setLook('classic'); // keep the tone respectful
    fill(lang, tone, name, v);
  };
  const setZoom = (z) => setAdj((a) => (personImg && !isCut(personImg) ? clampAdj({ ...a, z }, personImg, fmt) : { ...a, z }));
  const dragStart = (e) => { if (!personImg) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; };
  const dragMove = (e) => {
    const d = drag.current;
    if (!d || !personImg) return;
    const sc = 1080 / e.currentTarget.clientWidth, dx = (e.clientX - d.x) * sc, dy = (e.clientY - d.y) * sc;
    drag.current = { x: e.clientX, y: e.clientY };
    setAdj((a) => { const n = { ...a, x: a.x + dx, y: a.y + dy }; return isCut(personImg) ? n : clampAdj(n, personImg, fmt); });
  };
  const dragEnd = () => { drag.current = null; };
  const design = async () => {
    if (!idea.trim()) return;
    setDbusy(true); setMsg('');
    try {
      const r = await fetch('/api/design', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: idea }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Request failed');
      const ev = EVENTS[d.event] ? d.event : event, lg = CAP[d.lang] ? d.lang : lang, tn = ['warm', 'formal', 'short'].includes(d.tone) ? d.tone : tone;
      const nm = typeof d.name === 'string' && d.name.trim() ? d.name.trim() : name;
      setEvent(ev); setLang(lg); setTone(tn); setName(nm);
      if (LOOKS.some(([v]) => v === d.look)) setLook(d.look);
      if (typeof d.caption === 'string' && d.caption.trim()) { setCap(d.caption.trim()); setAuto(false); } else fill(lg, tn, nm, ev);
      const c = d.colors;
      setOv(c && /^#[0-9a-f]{6}$/i.test(c.c1) && /^#[0-9a-f]{6}$/i.test(c.c2) ? { c1: c.c1, c2: c.c2 } : null);
    } catch (e) { setMsg(e.message); } finally { setDbusy(false); }
  };
  const blob = () => new Promise((r) => cvRef.current.toBlob(r, 'image/png'));
  const download = async () => {
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'poster';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await blob()); a.download = `${event}-${slug}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const share = async () => {
    const file = new File([await blob()], `${event}-poster.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: cap }); } catch (e) {} }
    else setMsg('Sharing is not supported here. Use Download instead.');
  };
  const aiCaption = async () => {
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/caption', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, lang, tone, event }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Request failed');
      setCap(d.caption); setAuto(false);
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <Head>
        <title>Poster Maker</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <div className="wrap">
        <header className="top">
          <div className="brand">Poster Maker</div>
          <div className="seg">
            <button className={tab === 1 ? 'on' : ''} onClick={() => setTab(1)}>Create</button>
            <button className={tab === 2 ? 'on' : ''} onClick={() => setTab(2)}>Brand template</button>
          </div>
        </header>
        <div className="intro">
          <div className="eyebrow">{EVENTS[event].label} posts</div>
          <h1>Set it up once. Reuse it every day.</h1>
          <p>Your brand template, a name, a photo and a caption. A finished poster in under a minute.</p>
        </div>
        <div className="grid">
          <div className={`card ${tab === 1 ? '' : 'hide'}`}>
            <div className="step">Describe it</div>
            <textarea style={{ minHeight: 64 }} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="e.g. Birthday poster for Anita Patil in Marathi, warm tone, saffron theme" />
            <div className="row"><button className="btn p" onClick={design} disabled={dbusy}>{dbusy ? 'Designing…' : 'Design it'}</button></div>
            {ov && <p className="note" style={{ textAlign: 'left' }}>Colours changed for this poster only. <button className="btn" style={{ padding: '2px 8px', fontSize: 12 }} onClick={() => setOv(null)}>Use my template colours</button></p>}
            <div className="step" style={{ marginTop: 18 }}>1 · Who’s it for?</div>
            <label>Occasion</label>
            <select value={event} onChange={onEvent}>
              {Object.entries(EVENTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <label>{EVENTS[event].nameLabel}</label>
            <input type="text" value={name} onChange={onName} placeholder="e.g. Anita Patil" />
            <label>Their photo</label>
            <input type="file" accept="image/*" onChange={onPerson} />
            <p className="note" style={{ textAlign: 'left' }}>Your photo becomes the whole poster background. For a standing cut-out, upload a PNG with a transparent background.</p>
            {personImg && (
              <div>
                <label>Zoom</label>
                <input type="range" min="1" max="3" step="0.05" value={adj.z} onChange={(e) => setZoom(+e.target.value)} style={{ width: '100%' }} />
                <div className="row">
                  <button className="btn" onClick={() => setAdj({ z: 1, x: 0, y: 0 })}>Reset position</button>
                  <button className="btn" onClick={() => { setPersonImg(null); setAdj({ z: 1, x: 0, y: 0 }); }}>Remove photo</button>
                </div>
                <p className="note" style={{ textAlign: 'left' }}>Drag the poster to move the photo. Use Choose File again to change it.</p>
              </div>
            )}
            <div className="step" style={{ marginTop: 18 }}>2 · Say something</div>
            <div className="row">
              <div><label>Language</label>
                <select value={lang} onChange={(e) => { setLang(e.target.value); fill(e.target.value, tone, name); }}>
                  <option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option></select></div>
              <div><label>Tone</label>
                <select value={tone} onChange={(e) => { setTone(e.target.value); fill(lang, e.target.value, name); }}>
                  <option value="warm">Warm</option><option value="formal">Formal</option><option value="short">Short</option></select></div>
            </div>
            <label>Caption</label>
            <textarea value={cap} onChange={(e) => { setCap(e.target.value); setAuto(false); }} />
            <div className="row">
              <button className="btn" onClick={() => fill()}>Fill caption</button>
              <button className="btn" onClick={aiCaption} disabled={busy}>{busy ? 'Writing…' : 'Write with AI'}</button>
            </div>
            <div className="step" style={{ marginTop: 18 }}>3 · Pick a look</div>
            <div className="looks">
              {LOOKS.filter(([v]) => !(event === 'condolence' && v === 'celebration')).map(([v, label, bg]) => (
                <button key={v} type="button" className={`look ${look === v ? 'on' : ''}`} onClick={() => setLook(v)}><i style={{ background: bg }} />{label}</button>
              ))}
            </div>
            <label>Size</label>
            <select value={fmt} onChange={(e) => setFmt(+e.target.value)}>
              <option value={1080}>Square post</option><option value={1350}>Portrait post</option><option value={1920}>Story</option></select>
          </div>
          <div className={`card ${tab === 2 ? '' : 'hide'}`}>
            <div className="step">Your brand template</div>
            <label>Your name</label>
            <input type="text" value={tpl.leader} onChange={(e) => upd('leader', e.target.value)} placeholder="e.g. Rajesh Kulkarni" />
            <label>Title or organisation line (footer)</label>
            <input type="text" value={tpl.title} onChange={(e) => upd('title', e.target.value)} placeholder="e.g. Rajesh Kulkarni Mitra Mandal, Pune" />
            <label>Banner text (Political look)</label>
            <input type="text" value={tpl.tag || ''} onChange={(e) => upd('tag', e.target.value)} placeholder="e.g. Future Zilla Parishad Member" />
            <label>Your photo</label>
            <input type="file" accept="image/*" onChange={onLeader} />
            <div className="row">
              <div><label>Main colour</label><input type="color" value={tpl.c1} onChange={(e) => upd('c1', e.target.value)} /></div>
              <div><label>Second colour</label><input type="color" value={tpl.c2} onChange={(e) => upd('c2', e.target.value)} /></div>
            </div>
            <div className="row">
              {PRESETS.map(([n, a, b]) => (
                <button key={n} className="btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => setTpl((o) => ({ ...o, c1: a, c2: b }))}>{n}</button>
              ))}
            </div>
            <div className="row">
              <button className="btn" onClick={() => { upd('photo', null); setLeaderImg(null); }}>Remove photo</button>
              <button className="btn" onClick={exportTpl}>Export</button>
              <label className="btn" style={{ margin: 0, display: 'inline-block', fontSize: 14, color: 'var(--fg)' }}>Import<input type="file" accept=".json,application/json" hidden onChange={importTpl} /></label>
            </div>
            <p className="note">Saved on this device automatically. Every poster uses it.</p>
          </div>
          <div className="stage">
            <canvas ref={cvRef} style={{ touchAction: personImg ? 'none' : 'auto', cursor: personImg ? 'grab' : 'default' }} onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} />
            <div className="row">
              <button className="btn p" onClick={download}>Download PNG</button>
              {canShare && <button className="btn" onClick={share}>Share</button>}
            </div>
            <p className="note">{msg}</p>
          </div>
        </div>
      </div>
    </>
  );
}