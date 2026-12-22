/* 動く黒板エンジン：1280×720 のステージに要素を置いて動かす */
(function () {
  'use strict';

  // ---- 勘定科目のグループ（色分け用）----
  const GROUPS = {
    as: '現金 当座預金 普通預金 定期預金 小口現金 売掛金 受取手形 電子記録債権 クレジット売掛金 繰越商品 商品 備品 建物 車両運搬具 土地 貯蔵品 前払家賃 前払保険料 前払地代 前払費用 未収利息 未収家賃 未収地代 未収収益 未収入金 仮払消費税 仮払法人税等 貸付金 前払金 立替金 仮払金',
    li: '買掛金 支払手形 電子記録債務 借入金 当座借越 未払金 未払利息 未払家賃 未払給料 未払費用 前受家賃 前受地代 前受利息 前受収益 仮受消費税 未払消費税 未払法人税等 前受金 預り金 仮受金',
    eq: '資本金 繰越利益剰余金 利益準備金',
    re: '売上 売上高 受取家賃 受取地代 受取利息 雑益 貸倒引当金戻入 受取手数料 固定資産売却益',
    ex: '仕入 売上原価 給料 支払家賃 保険料 支払保険料 通信費 旅費交通費 消耗品費 雑費 雑損 貸倒引当金繰入 減価償却費 支払利息 租税公課 水道光熱費 発送費 法人税、住民税及び事業税 法人税等 貸倒損失 広告宣伝費 支払手数料',
    mi: '貸倒引当金 備品減価償却累計額 建物減価償却累計額 減価償却累計額',
  };
  const GROUP = {};
  for (const g in GROUPS) GROUPS[g].split(' ').forEach((n) => (GROUP[n] = g));
  const grp = (n) => GROUP[String(n).replace(/\s/g, '')] || 'ot';

  const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('ja-JP') : v == null ? '' : String(v));

  // 黒板の文字の書式： **強調**  ==マーカー==  [[勘定科目]]（色つき）  {表示|よみ}  \n 改行
  function md(s) {
    return fmt(s)
      .replace(/\{([^|}]*)\|[^}]*\}/g, '$1')
      .replace(/\[\[(.+?)\]\]/g, (m, a) => `<span class="ac g-${grp(a)}">${a}</span>`)
      .replace(/\*\*(.+?)\*\*/g, '<b class="em">$1</b>')
      .replace(/==(.+?)==/g, '<mark>$1</mark>')
      .replace(/\n/g, '<br>');
  }
  const isNum = (s) => /^[△▲\-]?\s?[\d,]+$/.test(String(s).trim()) || /^[△▲]?[\d,]+円?$/.test(String(s).trim());

  const E = {
    stage: null, svg: null, els: {}, instant: false, rate: 1, timers: [],
    md, grp, fmt,
  };

  E.init = function (stage) {
    E.stage = stage;
    E.layer = stage.querySelector('.layer');
    E.svg = stage.querySelector('svg.arrows');
  };

  E.cancel = function () {
    E.timers.forEach(clearTimeout);
    E.timers = [];
    E.stage.querySelectorAll('.chip').forEach((c) => c.remove());
  };
  E.later = function (fn, ms) {
    if (E.instant || !ms) return fn();
    E.timers.push(setTimeout(fn, ms / E.rate));
  };

  E.clear = function (keep) {
    keep = keep || [];
    for (const id of Object.keys(E.els)) if (!keep.includes(id)) remove(id);
  };

  function remove(id) {
    const el = E.els[id];
    if (!el) return;
    el.remove();
    delete E.els[id];
  }

  function place(el, o) {
    if (o.x != null) el.style.left = o.x + 'px';
    if (o.y != null) el.style.top = o.y + 'px';
    if (o.w != null) el.style.width = o.w + 'px';
    if (o.h != null) el.style.height = o.h + 'px';
  }

  function mk(o, cls, tag) {
    remove(o.id);
    const el = document.createElement(tag || 'div');
    el.className = 'el ' + cls + (o.cls ? ' ' + o.cls : '');
    el.dataset.id = o.id;
    place(el, o);
    if (o.size) el.style.fontSize = o.size + 'px';
    if (o.color) el.style.setProperty('--c', o.color);
    if (o.z) el.style.zIndex = o.z;
    if (!E.instant) el.classList.add('fx-' + (o.fx || 'up'));
    E.layer.appendChild(el);
    E.els[o.id] = el;
    return el;
  }

  // ---- 位置の取得（ステージ座標）----
  function scale() {
    const r = E.stage.getBoundingClientRect();
    return (E.rot ? r.height : r.width) / 1280 || 1;
  }
  function rectOfEl(node) {
    const s = scale();
    const sr = E.stage.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    // E.rot：全画面で90度回して表示しているとき（画面の下方向＝ステージの右方向）
    if (E.rot) return { x: (r.top - sr.top) / s, y: (sr.right - r.right) / s, w: r.height / s, h: r.width / s };
    return { x: (r.left - sr.left) / s, y: (r.top - sr.top) / s, w: r.width / s, h: r.height / s };
  }
  function cellNode(id, row, col) {
    const el = E.els[id];
    if (!el) return null;
    if (el.classList.contains('jr')) {
      const rows = el.querySelectorAll('.jc.' + row + ' .jrow');
      return rows[col] || null;
    }
    if (el.classList.contains('tac')) {
      const rows = el.querySelectorAll('.ts.' + row + ' .te');
      return rows[col] || null;
    }
    const tr = findRow(el, row);
    if (!tr) return null;
    if (col == null) return tr;
    return cellAt(tr, col);
  }
  function refNode(ref) {
    if (typeof ref === 'string') return E.els[ref] || null;
    if (Array.isArray(ref) && typeof ref[0] === 'string') return cellNode(ref[0], ref[1], ref[2]);
    return null;
  }
  function refRect(ref) {
    if (Array.isArray(ref) && typeof ref[0] === 'number') return { x: ref[0], y: ref[1], w: 0, h: 0 };
    const n = refNode(ref);
    return n ? rectOfEl(n) : null;
  }

  // ---- 表 ----
  function findRow(el, row) {
    const body = el.querySelectorAll('tbody tr');
    if (typeof row === 'number') return body[row] || null;
    for (const tr of body) {
      const first = tr.cells[0];
      if (first && first.textContent.trim() === row) return tr;
    }
    // 2列目以降に科目名がある表
    for (const tr of body) for (const td of tr.cells) if (td.textContent.trim() === row) return tr;
    return null;
  }
  // 列番号（colspan をふまえた見た目の列）
  function cellAt(tr, col) {
    let c = 0;
    for (const td of tr.cells) {
      const span = td.colSpan || 1;
      if (col >= c && col < c + span) return td;
      c += span;
    }
    return null;
  }
  function fillCell(td, spec) {
    if (spec && typeof spec === 'object') {
      td.innerHTML = md(spec.t);
      if (spec.cls) spec.cls.split(' ').forEach((k) => td.classList.add(k));
      if (spec.cs) td.colSpan = spec.cs;
      if (spec.rs) td.rowSpan = spec.rs;
    } else {
      td.innerHTML = md(spec);
    }
    const t = td.textContent.trim();
    if (t && isNum(t)) td.classList.add('num');
  }
  function buildRow(cells, tag, acct) {
    const tr = document.createElement('tr');
    cells.forEach((spec, i) => {
      const td = document.createElement(tag);
      fillCell(td, spec);
      if (acct && i === acct - 1 && tag === 'td') {
        const name = td.textContent.trim();
        if (name && grp(name) !== 'ot') td.innerHTML = `<span class="ac g-${grp(name)}">${td.innerHTML}</span>`;
      }
      tr.appendChild(td);
    });
    return tr;
  }

  // ---- 矢印（SVG）----
  function anchor(ref, side) {
    const r = refRect(ref);
    if (!r) return [0, 0];
    switch (side) {
      case 'l': return [r.x, r.y + r.h / 2];
      case 'r': return [r.x + r.w, r.y + r.h / 2];
      case 't': return [r.x + r.w / 2, r.y];
      case 'b': return [r.x + r.w / 2, r.y + r.h];
      default: return [r.x + r.w / 2, r.y + r.h / 2];
    }
  }
  function pt(p) {
    // [x,y] か ['id','r'] か ['id', row, col, 'r']
    if (typeof p[0] === 'number') return p;
    if (p.length === 2) return anchor(p[0], p[1]);
    return anchor([p[0], p[1], p[2]], p[3]);
  }

  // =========================================================
  //  アクション
  // =========================================================
  const A = {};

  A.text = (o) => {
    const el = mk(o, 'txt');
    if (o.align) el.style.textAlign = o.align;
    if (o.bold) el.style.fontWeight = 'bold';
    if (o.bg) el.style.background = o.bg;
    el.innerHTML = md(o.text);
  };

  A.box = (o) => {
    const el = mk(o, 'box');
    if (o.color) el.style.setProperty('--c', o.color);
    el.innerHTML = (o.title != null ? `<div class="bh">${md(o.title)}</div>` : '') +
      `<div class="bb">${md(o.text || '')}</div>`;
    if (o.align) el.querySelector('.bb').style.textAlign = o.align;
    if (o.fs) el.querySelector('.bb').style.fontSize = o.fs + 'px';
  };

  // 単色ブロック（貸借対照表の図など）
  A.block = (o) => {
    const el = mk(o, 'block g-' + (o.g || 'ot'));
    if (o.color) el.style.background = o.color;
    el.innerHTML = `<div>${md(o.text || '')}</div>`;
  };

  A.chip = (o) => {
    const el = mk(o, 'tag g-' + (o.g || 'ot'), 'div');
    el.innerHTML = md(o.text);
  };

  A.stamp = (o) => {
    const el = mk(Object.assign({ fx: 'stamp' }, o), 'stamp');
    el.innerHTML = md(o.text || '○');
  };

  A.ring = (o) => {
    const el = mk(Object.assign({ fx: 'ring' }, o), 'ringbox' + (o.round ? ' round' : ''));
    if (o.label) el.innerHTML = `<span class="rl">${md(o.label)}</span>`;
  };

  // 仕訳  dr/cr: [['現金', 1000], ...]
  A.jr = (o) => {
    const el = mk(Object.assign({ w: 560 }, o), 'jr');
    const row = (r) => `<div class="jrow"><span class="ac g-${grp(r[0])}">${md(r[0])}</span><span class="am">${fmt(r[1])}</span></div>`;
    el.innerHTML =
      (o.title ? `<div class="jt">${md(o.title)}</div>` : '') +
      `<div class="jh"><span>借方</span><span>貸方</span></div>` +
      `<div class="jb"><div class="jc dr">${(o.dr || []).map(row).join('')}</div><div class="jc cr">${(o.cr || []).map(row).join('')}</div></div>`;
    if (!E.instant) {
      el.querySelectorAll('.jrow').forEach((r, i) => {
        r.classList.add('fx-left');
        r.style.animationDelay = (0.25 + i * 0.35) / E.rate + 's';
      });
    }
  };

  // T字勘定   l / r : ['4/1 売上|10,000', ...]   先頭 = は合計行、! は赤字
  function tEntry(s) {
    const d = document.createElement('div');
    let t = String(s), cls = 'te';
    if (t[0] === '=') { cls += ' tot'; t = t.slice(1); }
    if (t[0] === '!') { cls += ' red'; t = t.slice(1); }
    if (t[0] === '~') { cls += ' dim'; t = t.slice(1); }
    const [a, b] = t.split('|');
    d.className = cls;
    d.innerHTML = `<span>${md(a || '')}</span><span class="am">${md(b == null ? '' : b)}</span>`;
    return d;
  }
  A.t = (o) => {
    const el = mk(Object.assign({ w: 360 }, o), 'tac');
    const g = grp(o.name);
    el.innerHTML = `<div class="tn"><span class="ac g-${g}">${md(o.name)}</span></div><div class="tb"><div class="ts l"></div><div class="ts r"></div></div>`;
    if (o.th) el.querySelector('.tb').style.minHeight = o.th + 'px';
    if (o.fs) el.style.fontSize = o.fs + 'px';
    (o.l || []).forEach((s) => el.querySelector('.ts.l').appendChild(tEntry(s)));
    (o.r || []).forEach((s) => el.querySelector('.ts.r').appendChild(tEntry(s)));
  };
  A.tadd = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    const side = el.querySelector('.ts.' + (o.side || 'l'));
    const d = tEntry(o.text);
    if (o.fly && !E.instant) {
      d.style.visibility = 'hidden';
      side.appendChild(d);
      flyChip(o.fly, d, o.chip || String(o.text).split('|').pop(), () => { d.style.visibility = ''; d.classList.add('fx-pop'); });
    } else {
      if (!E.instant) d.classList.add('fx-pop');
      side.appendChild(d);
    }
  };

  // 表  cols:[幅...]  head:[[...]] または [...]  rows:[[...]]
  A.tbl = (o) => {
    const el = mk(o, 'tbl');
    const t = document.createElement('table');
    if (o.fs) t.style.fontSize = o.fs + 'px';
    if (o.cols) {
      const cg = document.createElement('colgroup');
      o.cols.forEach((w) => { const c = document.createElement('col'); c.style.width = w + 'px'; cg.appendChild(c); });
      t.appendChild(cg);
      el.style.width = o.cols.reduce((a, b) => a + b, 0) + 'px';
    }
    const th = document.createElement('thead');
    let head = o.head || [];
    if (head.length && !Array.isArray(head[0])) head = [head];
    head.forEach((h) => th.appendChild(buildRow(h, 'th')));
    t.appendChild(th);
    const tb = document.createElement('tbody');
    (o.rows || []).forEach((r, i) => {
      const tr = buildRow(r, 'td', o.acct);
      if (o.rcls && o.rcls[i]) tr.className = o.rcls[i];
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    if (o.rh) t.style.setProperty('--rh', o.rh + 'px');
    el.appendChild(t);
    if (!E.instant && o.stagger) {
      tb.querySelectorAll('tr').forEach((tr, i) => {
        tr.classList.add('fx-fade');
        tr.style.animationDelay = (i * o.stagger) / 1000 / E.rate + 's';
      });
    }
  };

  A.cell = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    const tr = findRow(el, o.row != null ? o.row : o.r);
    if (!tr) return console.warn('row not found', o);
    const td = cellAt(tr, o.c);
    if (!td) return console.warn('cell not found', o);
    const done = () => {
      fillCell(td, o.text);
      if (o.cls) o.cls.split(' ').forEach((k) => td.classList.add(k));
      if (!E.instant) { td.classList.remove('fx-pop'); void td.offsetWidth; td.classList.add('fx-pop'); }
    };
    if (o.fly && !E.instant) flyChip(o.fly, td, o.chip || o.text, done);
    else done();
  };

  A.addrow = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    const tb = el.querySelector('tbody');
    const tr = buildRow(o.cells, 'td', o.acct);
    if (o.rcls) tr.className = o.rcls;
    const before = o.before != null ? findRow(el, o.before) : null;
    tb.insertBefore(tr, before);
    if (!E.instant) tr.classList.add('fx-fade');
  };

  A.hl = (o) => {
    let node;
    if (o.row != null || o.r != null) node = cellNode(o.id, o.row != null ? o.row : o.r, o.c);
    else node = E.els[o.id];
    if (!node) return;
    node.classList.add('hl');
    if (o.color) node.style.setProperty('--hl', o.color);
  };
  A.unhl = (o) => {
    const root = o && o.id ? E.els[o.id] : E.layer;
    if (!root) return;
    root.querySelectorAll('.hl').forEach((n) => n.classList.remove('hl'));
    root.classList && root.classList.remove('hl');
  };

  A.arrow = (o) => {
    remove(o.id);
    const [x1, y1] = pt(o.from), [x2, y2] = pt(o.to);
    const bend = o.bend || 0;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
    const ns = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(ns, 'g');
    g.classList.add('el-arrow');
    const color = o.color || '#ff8a1c';
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`);
    p.setAttribute('stroke', color);
    p.setAttribute('stroke-width', o.sw || 4);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke-linecap', 'round');
    if (o.dash) p.setAttribute('stroke-dasharray', '10 8');
    g.appendChild(p);
    // 矢じり
    const ang = Math.atan2(y2 - cy, x2 - cx), hs = o.hs || 16;
    const h = document.createElementNS(ns, 'path');
    h.setAttribute('d', `M${x2},${y2} L${x2 - hs * Math.cos(ang - 0.45)},${y2 - hs * Math.sin(ang - 0.45)} L${x2 - hs * Math.cos(ang + 0.45)},${y2 - hs * Math.sin(ang + 0.45)} Z`);
    h.setAttribute('fill', color);
    if (!o.nohead) g.appendChild(h);
    if (o.label) {
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', cx + (o.lx || 0));
      t.setAttribute('y', cy - 10 + (o.ly || 0));
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('fill', color);
      t.setAttribute('class', 'al');
      t.textContent = o.label;
      g.appendChild(t);
    }
    E.svg.appendChild(g);
    if (!E.instant && !o.dash) {
      const L = p.getTotalLength();
      p.style.strokeDasharray = L;
      p.style.strokeDashoffset = L;
      p.getBoundingClientRect();
      p.style.transition = `stroke-dashoffset ${0.6 / E.rate}s ease`;
      p.style.strokeDashoffset = 0;
      h.style.opacity = 0;
      h.style.transition = `opacity .2s ${0.5 / E.rate}s`;
      requestAnimationFrame(() => (h.style.opacity = 1));
    } else if (!E.instant) g.classList.add('fx-fade');
    // els に登録（remove で消せるよう）
    E.els[o.id] = g;
  };

  // 数直線（経過勘定・減価償却の月割り）
  A.tl = (o) => {
    const el = mk(o, 'tl');
    el.style.width = o.w + 'px';
    const n = o.n || 12;
    let html = '<div class="axis"></div>';
    for (let i = 0; i <= n; i++) html += `<div class="tick" style="left:${(i / n) * 100}%"></div>`;
    (o.labels || []).forEach(([at, lab, cls]) => {
      html += `<div class="tlab ${cls || ''}" style="left:${(at / n) * 100}%">${md(lab)}</div>`;
    });
    el.innerHTML = html;
    el.dataset.n = n;
  };
  A.tlseg = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    const n = +el.dataset.n;
    const old = el.querySelector(`[data-sid="${o.sid}"]`);
    if (old) old.remove();
    const d = document.createElement('div');
    d.className = 'seg';
    d.dataset.sid = o.sid;
    d.style.left = (o.from / n) * 100 + '%';
    d.style.width = ((o.to - o.from) / n) * 100 + '%';
    d.style.bottom = 14 + (o.row || 0) * 52 + 'px';
    d.style.background = o.color || '#7aa7ff';
    d.innerHTML = `<span>${md(o.label || '')}</span>`;
    if (!E.instant) d.classList.add('fx-grow');
    el.appendChild(d);
  };
  A.tlmark = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    const n = +el.dataset.n;
    const d = document.createElement('div');
    d.className = 'tmark';
    d.style.left = (o.at / n) * 100 + '%';
    if (o.color) d.style.setProperty('--c', o.color);
    d.innerHTML = `<span>${md(o.label || '')}</span>`;
    if (!E.instant) d.classList.add('fx-fade');
    el.appendChild(d);
  };

  // 流れ図  items:['取引','仕訳',...]
  A.flow = (o) => {
    const el = mk(o, 'flow');
    const bw = o.bw || 150, bh = o.bh || 64, gap = o.gap || 44, dir = o.dir || 'h';
    let html = '';
    o.items.forEach((it, i) => {
      const x = dir === 'h' ? i * (bw + gap) : 0;
      const y = dir === 'h' ? 0 : i * (bh + gap);
      html += `<div class="fi" data-i="${i}" style="left:${x}px;top:${y}px;width:${bw}px;height:${bh}px">${md(it)}</div>`;
      if (i < o.items.length - 1) {
        const ax = dir === 'h' ? x + bw : x + bw / 2 - 12;
        const ay = dir === 'h' ? y + bh / 2 - 14 : y + bh;
        html += `<div class="fa ${dir}" style="left:${ax}px;top:${ay}px;width:${dir === 'h' ? gap : 24}px;height:${dir === 'h' ? 28 : gap}px"></div>`;
      }
    });
    el.innerHTML = html;
    if (!E.instant && o.stagger !== 0) {
      el.querySelectorAll('.fi,.fa').forEach((n, i) => {
        n.classList.add('fx-fade');
        n.style.animationDelay = (i * (o.stagger || 120)) / 1000 / E.rate + 's';
      });
    }
  };
  A.flowon = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    const list = Array.isArray(o.i) ? o.i : [o.i];
    if (o.only) el.querySelectorAll('.fi').forEach((n) => n.classList.remove('on'));
    list.forEach((i) => {
      const n = el.querySelector(`.fi[data-i="${i}"]`);
      if (n) n.classList.toggle('on', o.on !== false);
    });
  };

  A.move = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    el.classList.add('moving');
    place(el, o);
    if (o.size) el.style.fontSize = o.size + 'px';
  };
  A.set = (o) => {
    const el = E.els[o.id];
    if (!el) return;
    const tgt = el.querySelector('.bb') || el;
    if (o.title != null && el.querySelector('.bh')) el.querySelector('.bh').innerHTML = md(o.title);
    if (o.text != null) tgt.innerHTML = md(o.text);
    if (o.color) el.style.setProperty('--c', o.color);
    if (!E.instant) { el.classList.remove('fx-pop', 'fx-up'); void el.offsetWidth; el.classList.add('fx-pop'); }
  };
  A.style = (o) => {
    const el = E.els[o.id];
    if (el) Object.assign(el.style, o.css);
  };
  A.cls = (o) => {
    (Array.isArray(o.id) ? o.id : [o.id]).forEach((id) => {
      const el = E.els[id];
      if (!el) return;
      if (o.add) o.add.split(' ').forEach((k) => el.classList.add(k));
      if (o.rm) o.rm.split(' ').forEach((k) => el.classList.remove(k));
    });
  };
  A.del = (o) => {
    const ids = o.ids || [o.id];
    ids.forEach((id) => {
      const el = E.els[id];
      if (!el) return;
      if (E.instant) return remove(id);
      el.classList.add('fx-out');
      delete E.els[id];
      E.timers.push(setTimeout(() => el.remove(), 350));
    });
  };
  A.clear = (o) => {
    const keep = (o && o.keep) || [];
    if (E.instant) return E.clear(keep);
    for (const id of Object.keys(E.els)) if (!keep.includes(id)) A.del({ id });
  };

  // 移動するチップ（転記のアニメーション）
  function flyChip(from, toNode, text, done) {
    const fr = refRect(from);
    const tr = rectOfEl(toNode);
    if (!fr) return done();
    const c = document.createElement('div');
    c.className = 'chip';
    c.innerHTML = md(text);
    E.stage.appendChild(c);
    const cw = c.offsetWidth, ch = c.offsetHeight;
    c.style.left = fr.x + fr.w / 2 - cw / 2 + 'px';
    c.style.top = fr.y + fr.h / 2 - ch / 2 + 'px';
    c.getBoundingClientRect();
    c.style.transition = `left ${0.85 / E.rate}s cubic-bezier(.5,0,.3,1), top ${0.85 / E.rate}s cubic-bezier(.5,0,.3,1)`;
    c.style.left = tr.x + tr.w / 2 - cw / 2 + 'px';
    c.style.top = tr.y + tr.h / 2 - ch / 2 + 'px';
    E.timers.push(setTimeout(() => { c.remove(); done(); }, 880 / E.rate));
  }
  A.fly = (o) => {
    if (E.instant) return;
    const tn = refNode(o.to);
    if (tn) flyChip(o.from, tn, o.text, () => {});
  };

  // ---- 実行 ----
  E.exec = function (a) {
    const f = A[a.a];
    if (!f) return console.warn('unknown action', a);
    try { f(a); } catch (e) { console.error('action failed', a, e); }
  };
  E.run = function (acts, instant) {
    if (!acts) return 0;
    if (!Array.isArray(acts)) acts = [acts];
    E.instant = !!instant;
    let maxT = 0;
    for (const a of acts) {
      const t = a.t || 0;
      const extra = a.fly ? 900 : a.a === 'jr' ? 400 + ((a.dr || []).length + (a.cr || []).length) * 350 : 500;
      maxT = Math.max(maxT, t + extra);
      if (instant || !t) E.exec(a);
      else E.timers.push(setTimeout(() => { const keep = E.instant; E.instant = false; E.exec(a); E.instant = keep; }, t / E.rate));
    }
    E.instant = false;
    return maxT;
  };

  window.E = E;
})();
