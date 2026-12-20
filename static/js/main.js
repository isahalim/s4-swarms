// S⁴ project site. Plain script, no build step.
// Results are read from results/results.json and results/videos.json.
// Those files are written only from real experiment runs. If they are empty,
// each section shows that it is waiting for results.
{
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Conditions, in a fixed order with fixed colours.
  const COND = [
    { id: 'none', name: 'No talking, no looking', col: 'var(--c-none)' },
    { id: 'tell', name: 'Talking only', col: 'var(--c-tell)' },
    { id: 'look', name: 'Looking only', col: 'var(--c-look)' },
    { id: 'both', name: 'Talking and looking', col: 'var(--c-both)' },
    { id: 'solo', name: 'One model alone', col: 'var(--c-solo)' },
  ];
  const condOf = id => COND.find(c => c.id === id) || { id, name: id, col: 'var(--c-none)' };
  const VIDCOL = { original: 'Original video', ...Object.fromEntries(COND.map(c => [c.id, c.name])) };

  // ---------- Hero: the letters S4 drawn by a swarm of dots ----------
  const cv = $('#swarm');
  const ctx = cv.getContext('2d');
  let dots = [], W = 0, H = 0, mouse = { x: -1e4, y: -1e4 }, swarmRun = true;
  const AGENT = ['#0173B2', '#029E73', '#DE8F05', '#CC78BC'];

  function buildSwarm() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const o = off.getContext('2d');
    const fs = Math.min(H * 0.92, W * 0.42);
    o.fillStyle = '#000';
    o.textAlign = 'center'; o.textBaseline = 'middle';
    o.font = `700 ${fs}px "Space Grotesk", Inter, sans-serif`;
    o.fillText('S', W / 2 - fs * 0.22, H / 2 + fs * 0.04);
    o.font = `700 ${fs * 0.5}px "Space Grotesk", Inter, sans-serif`;
    o.fillText('4', W / 2 + fs * 0.27, H / 2 - fs * 0.2);
    const data = o.getImageData(0, 0, W, H).data;
    const step = Math.max(14, Math.round(W / 58));
    const pts = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    let minX = Infinity, maxX = -Infinity;
    pts.forEach(([x]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); });
    // Each team member owns one span of the logo, like a span of the timeline.
    const xs = pts.map(p => p[0]).sort((p, q) => p - q);
    const size = step * 1.3;
    dots = pts.map(([x, y], i) => ({
      hx: x, hy: y, x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 60, vx: 0, vy: 0,
      s: size, a: (Math.random() - 0.5) * 0.5, sp: glyphSprite(i, size),
      // Idle life: each one drifts around its spot, sways, and now and then hops.
      ph: Math.random() * 6.28, fx: 0.6 + Math.random() * 0.8, fy: 0.5 + Math.random() * 0.9,
      amp: step * (0.12 + Math.random() * 0.12), hop: 2 + Math.random() * 8,
    }));
    if (reduce) dots.forEach(d => { d.x = d.hx; d.y = d.hy; });
  }
  function tick(now = 0) {
    const sec = now / 1000;
    ctx.clearRect(0, 0, W, H);
    for (const d of dots) {
      // Where this glyphling wants to be right now: its home spot plus a small wander.
      let ox = 0, oy = 0, sway = 0, jump = 0;
      if (!reduce) {
        ox = Math.sin(sec * d.fx + d.ph) * d.amp;
        oy = Math.cos(sec * d.fy + d.ph * 1.3) * d.amp;
        sway = Math.sin(sec * (d.fx + 0.7) + d.ph) * 0.18;
        const hp = (sec + d.ph * 3) % d.hop;           // a quick hop every few seconds
        if (hp < 0.35) jump = Math.sin(hp / 0.35 * Math.PI) * d.s * 0.4;
      }
      const dx = d.x - mouse.x, dy = d.y - mouse.y, dd = dx * dx + dy * dy, R = 90;
      if (dd < R * R) { const f = (R - Math.sqrt(dd)) / R; d.vx += dx * f * 0.08; d.vy += dy * f * 0.08; }
      d.vx += (d.hx + ox - d.x) * 0.02; d.vy += (d.hy + oy - d.y) * 0.02;
      d.vx *= 0.86; d.vy *= 0.86; d.x += d.vx; d.y += d.vy;
      // Each point of the logo is a tiny black glyphling with its own one-off shape.
      const sp = d.sp, tilt = d.a + sway + d.vx * 0.04, w = d.s, h = d.s * 1.2;
      ctx.save(); ctx.translate(d.x, d.y - jump); ctx.rotate(tilt);
      ctx.drawImage(sp, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
    if (swarmRun && !reduce) requestAnimationFrame(tick);
  }
  const pos = e => { const b = cv.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; };
  cv.addEventListener('pointermove', pos);
  cv.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  const swarmObs = new IntersectionObserver(([e]) => {
    const was = swarmRun; swarmRun = e.isIntersecting;
    if (swarmRun && !was && !reduce) requestAnimationFrame(tick);
  });
  let rz;
  const swarmResize = new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { buildSwarm(); if (reduce) tick(); }, 120); });
  // Every glyphling in the logo gets its own shape: one lens eye plus 2-3 ink strokes
  // (arms, hooks, loops, arcs), picked from a seeded random generator so no two match.
  // Drawn once into a small canvas each, so the swarm stays fast.
  function glyphSprite(seed, size) {
    let t = (seed + 1) * 2654435761 >>> 0;
    const rnd = () => ((t = (t ^ (t << 13)) >>> 0, t = (t ^ (t >>> 17)) >>> 0, t = (t ^ (t << 5)) >>> 0) % 10000) / 10000;
    const dpr = Math.min(devicePixelRatio || 1, 2), S = Math.ceil(size * dpr);
    const c = document.createElement('canvas');
    c.width = S; c.height = Math.ceil(S * 1.2);
    const g = c.getContext('2d');
    g.scale(S / 100, S / 100);
    const ex = 50, ey = 60, er = 15, TAU = Math.PI * 2;
    const parts = [];
    const n = 2 + (rnd() < 0.45 ? 1 : 0);
    const base = rnd() * TAU;
    for (let i = 0; i < n; i++) {
      const ang = base + i * TAU / n + (rnd() - 0.5) * 1.2;
      const sx = ex + Math.cos(ang) * er, sy = ey + Math.sin(ang) * er;
      const L = 18 + rnd() * 22, kind = Math.floor(rnd() * 5);
      const tx = ex + Math.cos(ang) * (er + L), ty = ey + Math.sin(ang) * (er + L);
      const side = rnd() < 0.5 ? -1 : 1, bend = ang + side * Math.PI / 2;
      parts.push(p => {
        p.moveTo(sx, sy);
        if (kind === 0) { p.lineTo(tx, ty); }                                              // straight arm
        else if (kind === 1) { p.lineTo(tx, ty); p.lineTo(tx + Math.cos(bend) * 12, ty + Math.sin(bend) * 12); } // bent arm
        else if (kind === 2) { p.quadraticCurveTo(tx + Math.cos(bend) * 16, ty + Math.sin(bend) * 16, tx, ty); } // curved arm
        else if (kind === 3) { p.lineTo(tx, ty); p.moveTo(tx + 6, ty); p.arc(tx, ty, 6, 0, TAU); }          // arm with a ring
        else { const r = er + 10 + rnd() * 6, a2 = ang + side * (1.2 + rnd() * 1.6);                     // arc hugging the eye
          p.moveTo(ex + Math.cos(ang) * r, ey + Math.sin(ang) * r); p.arc(ex, ey, r, ang, a2, side < 0); }
      });
    }
    const trace = () => { g.beginPath(); parts.forEach(f => f(g)); g.moveTo(ex + er, ey); g.arc(ex, ey, er, 0, TAU); };
    g.lineCap = g.lineJoin = 'round';
    trace(); g.strokeStyle = '#d9d9d6'; g.lineWidth = 15; g.stroke();     // light rim so black reads on the dark hero
    trace(); g.strokeStyle = '#000'; g.lineWidth = 10; g.stroke();        // black body
    g.beginPath(); g.arc(ex, ey, er - 4, 0, TAU); g.fillStyle = '#fff'; g.fill();  // eye white
    const pa = rnd() * TAU;
    g.beginPath(); g.arc(ex + Math.cos(pa) * 3, ey + Math.sin(pa) * 3, 5.5, 0, TAU); g.fillStyle = '#000'; g.fill(); // pupil
    return c;
  }
  const sprites = Promise.resolve();
  Promise.all([document.fonts?.ready, sprites]).then(() => {
    buildSwarm(); tick(); swarmObs.observe(cv); swarmResize.observe(cv);
  });

  // ---------- Glyphling mascots in the hero: eyes follow the pointer ----------
  const crew = $('#crew');
  crew.innerHTML = ['g1', 'g2', 'g3', 'g4'].map(id => {
    const sym = document.getElementById(id);
    return `<svg viewBox="0 0 100 120" aria-hidden="true">${sym.innerHTML}</svg>`;
  }).join('');
  if (!reduce) addEventListener('pointermove', e => {
    crew.querySelectorAll('svg').forEach(svg => {
      const p = svg.querySelector('.pupil'), c = p.firstElementChild, b = svg.getBoundingClientRect();
      const k = b.width / 100, cx = b.left + c.cx.baseVal.value * k, cy = b.top + c.cy.baseVal.value * k;
      const a = Math.atan2(e.clientY - cy, e.clientX - cx), d = Math.min(6, Math.hypot(e.clientX - cx, e.clientY - cy) / 40);
      p.setAttribute('transform', `translate(${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)})`);
    });
  }, { passive: true });

  // ---------- Sticky section nav and reveal (after VEFX-Bench) ----------
  const toc = $('#toc');
  const heroObs = new IntersectionObserver(([e]) => toc.classList.toggle('on', !e.isIntersecting), { rootMargin: '-60px 0px 0px 0px' });
  heroObs.observe($('#hero'));
  const links = [...toc.querySelectorAll('a')];
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-80px 0px -55% 0px' });
  document.querySelectorAll('section[id]').forEach(s => secObs.observe(s));

  // ---------- Timeline drawing ----------
  // 3 tracks x 12 shots. Member k starts on columns 3k..3k+2 and edits its 9 shots one at a time.
  const TRACKS = ['#tl-v', '#tl-e', '#tl-a'];
  const TOOLS_BY_TRACK = [['T', 'F', 'R', 'O'], ['R', 'O', 'R', 'F'], ['T', 'T', 'T', 'T']];
  TRACKS.forEach((id, t) => {
    $(id).innerHTML = Array.from({ length: 12 }, (_, i) => {
      const k = Math.floor(i / 3);
      return `<div class="shot" data-k="${k}" style="--col:${AGENT[k]}"><b>${TOOLS_BY_TRACK[t][(i * 3 + t + k) % 4]}</b></div>`;
    }).join('');
  });
  $('#tl-own').innerHTML = '<span></span>' + AGENT.map((c, k) => `<span style="--col:${c}"><svg viewBox="0 0 100 120" aria-hidden="true"><use href="#g${k + 1}"/></svg>Member ${k + 1}</span>`).join('');
  // Order each member works in: its three columns, track by track.
  const jobs = AGENT.map((_, k) => TRACKS.flatMap(id => [0, 1, 2].map(j => $(id).children[k * 3 + j])));
  let step = 0;
  const tlTick = () => {
    jobs.forEach(list => list.forEach((el, i) => {
      el.classList.toggle('done', i < step);
      el.classList.toggle('now', i === step);
    }));
    step = step >= 12 ? 0 : step + 1; // 9 edits, then a short pause, then start again
  };
  if (reduce) { step = 9; tlTick(); } else { tlTick(); setInterval(tlTick, 900); }

  // ---------- Tools ----------
  const TOOLS = [
    ['Trim', 'Cut and move clips on the timeline.', 'ffmpeg · fast'],
    ['Outline', 'Find an object and trace it in every frame.', 'SAM 2.1 · small'],
    ['Fill in', 'Remove an object and fill the gap.', 'ProPainter or VACE · heavy'],
    ['Restyle', 'Change the look of a shot, frame by frame.', 'SVEET · heavy'],
    ['Describe', 'Say in words what is in some frames.', 'Qwen3-VL 2B · small'],
    ['Look', 'Get a short summary of one teammate\'s work.', 'new in S⁴'],
  ];
  $('#tools').innerHTML = TOOLS.map(([n, d, m]) => `<div class="tool"><div class="n">${n}</div><div>${d}</div><div class="m">${m}</div></div>`).join('');

  // ---------- Copy citation ----------
  $('#copy').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText($('#bib').textContent); e.target.textContent = 'Copied'; }
    catch { e.target.textContent = 'Select and copy'; }
    setTimeout(() => { e.target.textContent = 'Copy'; }, 1600);
  });

  // ---------- Empty state ----------
  const empty = (what) => `<div class="empty"><b>No results yet.</b>${esc(what)} This fills in by itself when the real runs finish.</div>`;

  // ---------- Videos ----------
  function renderVideos(v) {
    const rows = Array.isArray(v?.rows) ? v.rows.filter(r => Array.isArray(r.clips) && r.clips.some(c => c.src)) : [];
    if (!rows.length) {
      const cols = ['original', 'solo', 'tell', 'both'];
      $('#show').innerHTML = `<div class="srow"><div class="prompt"><span class="lab">Editing job</span>Will be one of the real test jobs.</div>
        <div class="vids">${cols.map(c => `<div class="vcell"><div class="empty-v">Waiting for a real run</div>
        <div class="vlab"><i style="--col:${c === 'original' ? '#888' : condOf(c).col}"></i>${esc(VIDCOL[c])}</div></div>`).join('')}</div></div>`;
      return;
    }
    $('#show').innerHTML = rows.map(r => `<div class="srow reveal">
      <div class="prompt"><span class="lab">Editing job</span>${r.kind ? `<span class="kind">${esc(r.kind)}</span>` : ''}${esc(r.instruction)}</div>
      <div class="vids">${r.clips.map(c => `<div class="vcell${r.portrait ? ' portrait' : ''}">
        ${c.src ? `<video src="${esc(c.src)}" muted loop playsinline preload="metadata" aria-label="${esc(VIDCOL[c.who] || c.who)}"></video>` : '<div class="empty-v">Waiting for a real run</div>'}
        <div class="vlab"><i style="--col:${c.who === 'original' ? '#888' : condOf(c.who).col}"></i>${esc(c.label || VIDCOL[c.who] || c.who)}</div>
        ${c.scores ? `<div class="badges">${Object.entries(c.scores).map(([k, s]) => `<span class="badge">${esc(k)}: ${esc(s)}</span>`).join('')}</div>` : ''}
      </div>`).join('')}</div></div>`).join('');
    // Play videos only while they are on screen (after VEFX-Bench).
    const vidObs = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !reduce) e.target.play().catch(() => {}); else e.target.pause();
    }), { threshold: 0.2 });
    document.querySelectorAll('#show video').forEach(x => vidObs.observe(x));
    revealAll();
  }

  // ---------- Stats helpers ----------
  const num = x => typeof x === 'number' && isFinite(x);
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const sd = a => a.length < 2 ? 0 : Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1));
  const fmt = (x, d = 0) => num(x) ? x.toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
  const pct = x => num(x) ? fmt(x * 100, 1) + '%' : '–';
  const groupBy = (rows, k) => rows.reduce((m, r) => ((m[r[k]] ||= []).push(r), m), {});

  // ---------- Main comparison ----------
  function renderMain(rows) {
    rows = (rows || []).filter(r => r && r.condition && num(r.success));
    if (!rows.length) { $('#res').innerHTML = empty('The four kinds of team have not finished training.'); return; }
    const g = groupBy(rows, 'condition');
    const order = COND.filter(c => g[c.id]);
    const agg = order.map(c => {
      const rs = g[c.id], col = k => rs.map(r => r[k]).filter(num);
      const m = k => col(k).length ? mean(col(k)) : null;
      return { c, n: rs.length, s: mean(col('success')), ssd: sd(col('success')), tokens: m('tokens'), loads: m('tool_loads'), reread: m('reread_ratio'), wait: m('wait_s'), looks: m('looks'), msgs: m('messages') };
    });
    const bars = agg.map(a => `<div class="bar"><span><span class="sw" style="background:${a.c.col}"></span>${esc(a.c.name)}</span>
      <div class="tk"><div class="fl" style="--col:${a.c.col};width:${Math.max(0, Math.min(1, a.s)) * 100}%"></div></div>
      <span class="v">${pct(a.s)}</span></div>`).join('');
    const table = `<div class="scroll"><table><thead><tr><th>Team</th><th>Jobs done</th><th>Runs</th><th>Words</th><th>Messages</th><th>Looks</th><th>Tool loads</th><th>Frames read ÷ unique</th><th>Wait (s)</th></tr></thead><tbody>
      ${agg.map(a => `<tr><td><span class="sw" style="background:${a.c.col}"></span>${esc(a.c.name)}</td><td>${pct(a.s)} ± ${fmt(a.ssd * 100, 1)}</td><td>${a.n}</td><td>${fmt(a.tokens)}</td><td>${fmt(a.msgs, 1)}</td><td>${fmt(a.looks, 1)}</td><td>${fmt(a.loads, 1)}</td><td>${fmt(a.reread, 2)}</td><td>${fmt(a.wait, 1)}</td></tr>`).join('')}
      </tbody></table></div><p class="small muted" style="margin-top:10px">Share of test jobs fully done, averaged over training runs (± spread between runs). Other columns are averages per job.</p>`;
    $('#res').innerHTML = `<h3 style="margin-top:24px">Share of test jobs fully done</h3><div class="bars">${bars}</div>${table}`;
  }

  // ---------- SVG charts ----------
  function chart(host, { series, xs, xlog, xlab, ylab, ymax, connect, legendTitle }) {
    host.innerHTML = `<div class="chart"><svg role="img" aria-label="${esc(ylab)} against ${esc(xlab)}"></svg><div class="tip"></div></div>
      <div class="legend">${series.map(s => `<span><span class="sw" style="background:${s.c.col}"></span>${esc(s.c.name)}</span>`).join('')}</div>`;
    const svg = host.querySelector('svg'), tip = host.querySelector('.tip');
    const draw = () => {
      const w = svg.clientWidth, h = svg.clientHeight, L = 52, R = 120, T = 14, B = 44;
      const allX = xs || series.flatMap(s => s.pts.map(p => p.x));
      let x0 = Math.min(...allX), x1 = Math.max(...allX);
      if (x0 === x1) { x0 -= 1; x1 += 1; }
      const tx = xlog ? v => Math.log2(v) : v => v;
      const X = v => L + (tx(v) - tx(x0)) / (tx(x1) - tx(x0)) * (w - L - R);
      const Y = v => T + (1 - v / ymax) * (h - T - B);
      const ticksX = xs || [x0, (x0 + x1) / 2, x1];
      const ticksY = [0, .25, .5, .75, 1].map(f => f * ymax);
      let s = `<g stroke="var(--line)">${ticksY.map(v => `<line x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}"/>`).join('')}</g>`;
      s += ticksY.map(v => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${ymax === 1 ? Math.round(v * 100) + '%' : fmt(v, 2)}</text>`).join('');
      s += ticksX.map(v => `<text x="${X(v)}" y="${h - B + 20}" text-anchor="middle">${fmt(v, xs ? 0 : 2)}</text>`).join('');
      s += `<text x="${(L + w - R) / 2}" y="${h - 4}" text-anchor="middle">${esc(xlab)}</text>`;
      s += `<text transform="translate(12 ${(T + h - B) / 2}) rotate(-90)" text-anchor="middle">${esc(ylab)}</text>`;
      const labels = [];
      series.forEach(se => {
        const p = [...se.pts].sort((a, b) => a.x - b.x);
        if (connect && p.length > 1) s += `<path d="${p.map((q, i) => (i ? 'L' : 'M') + X(q.x) + ' ' + Y(q.y)).join('')}" fill="none" stroke="${se.c.col}" stroke-width="2"/>`;
        p.forEach(q => {
          if (num(q.lo) && num(q.hi)) s += `<line x1="${X(q.x)}" x2="${X(q.x)}" y1="${Y(q.lo)}" y2="${Y(q.hi)}" stroke="${se.c.col}" stroke-width="1.5" opacity=".6"/>`;
          s += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="5" fill="${se.c.col}" stroke="var(--bg)" stroke-width="2"/>`;
          s += `<circle class="hit" cx="${X(q.x)}" cy="${Y(q.y)}" r="14" fill="transparent" data-t="${esc(se.c.name + ' · ' + q.tip)}"/>`;
        });
        if (connect && p.length) labels.push({ y: Y(p[p.length - 1].y), x: X(p[p.length - 1].x), t: se.c.name });
      });
      labels.sort((a, b) => a.y - b.y).forEach((l, i, a) => { if (i && l.y - a[i - 1].y < 15) l.y = a[i - 1].y + 15; });
      s += labels.map(l => `<text class="lbl" x="${l.x + 10}" y="${l.y + 4}">${esc(l.t)}</text>`).join('');
      svg.innerHTML = s;
    };
    const ro = new ResizeObserver(draw); ro.observe(svg);
    svg.addEventListener('pointermove', e => {
      const t = e.target.closest?.('.hit');
      if (!t) { tip.style.opacity = 0; return; }
      tip.textContent = t.dataset.t;
      tip.style.left = t.getAttribute('cx') + 'px'; tip.style.top = t.getAttribute('cy') + 'px'; tip.style.opacity = 1;
    });
    svg.addEventListener('pointerleave', () => { tip.style.opacity = 0; });
  }

  function renderScaling(rows) {
    rows = (rows || []).filter(r => r && r.condition && num(r.agents) && num(r.success));
    if (!rows.length) { $('#scale').innerHTML = empty('Teams have not yet been tested at other sizes.'); return; }
    const g = groupBy(rows, 'condition');
    const xs = [...new Set(rows.map(r => r.agents))].sort((a, b) => a - b);
    const series = COND.filter(c => g[c.id]).map(c => ({
      c, pts: Object.entries(groupBy(g[c.id], 'agents')).map(([n, rs]) => {
        const v = rs.map(r => r.success);
        return { x: +n, y: mean(v), lo: Math.min(...v), hi: Math.max(...v), tip: `${n} members: ${pct(mean(v))} done (${v.length} run${v.length > 1 ? 's' : ''})` };
      }),
    }));
    chart($('#scale'), { series, xs, xlog: true, xlab: 'Team members at test time (practiced with 4)', ylab: 'Jobs fully done', ymax: 1, connect: true });
    $('#scale').insertAdjacentHTML('beforeend', `<div class="scroll" style="margin-top:16px"><table><thead><tr><th>Team</th>${xs.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${series.map(s => `<tr><td><span class="sw" style="background:${s.c.col}"></span>${esc(s.c.name)}</td>${xs.map(x => { const p = s.pts.find(q => q.x === x); return `<td>${p ? pct(p.y) : '–'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`);
  }

  function renderPareto(rows) {
    rows = (rows || []).filter(r => r && r.condition && num(r.cost) && num(r.success));
    if (!rows.length) { $('#pareto').innerHTML = empty('Cost and quality have not been measured yet.'); return; }
    const g = groupBy(rows, 'condition');
    const series = COND.filter(c => g[c.id]).map(c => ({ c, pts: g[c.id].map(r => ({ x: r.cost, y: r.success, tip: `${r.label ? r.label + ': ' : ''}${pct(r.success)} done at cost ${fmt(r.cost, 2)}` })) }));
    chart($('#pareto'), { series, xlab: 'Cost per job (share of budget used)', ylab: 'Jobs fully done', ymax: 1, connect: false });
  }

  // ---------- Load results ----------
  const load = p => fetch(p, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all([load('results/results.json'), load('results/videos.json')]).then(([res, vid]) => {
    renderVideos(vid);
    renderMain(res?.main);
    renderScaling(res?.scaling);
    renderPareto(res?.pareto);
    if (res?.updated) {
      $('#updated').textContent = `Results last updated ${res.updated}${res.run ? ' from run ' + res.run : ''}.`;
      if ((res.main || []).length) $('#status').classList.add('live');
    }
  });

  // ---------- Reveal on scroll ----------
  const revObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); revObs.unobserve(e.target); } }), { threshold: 0.08 });
  function revealAll() { document.querySelectorAll('.reveal:not(.vis)').forEach(el => revObs.observe(el)); }
  revealAll();
}
