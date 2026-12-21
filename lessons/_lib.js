/* 台本を書くための短い関数
   ステップ： S('ナレーション', アクション...)   Q(...) は終わったら一時停止（例題）
   ナレーションの {表示|よみ} は字幕に「表示」、音声に「よみ」を使う */
window.BOKI = window.BOKI || { lessons: [] };

function S(say, ...acts) { return { say, do: acts.flat(Infinity).filter(Boolean) }; }
function Q(say, ...acts) { return Object.assign(S(say, ...acts), { pause: true }); }
function hold(ms, step) { step.hold = ms; return step; }
function at(ms, ...acts) { return acts.flat(Infinity).filter(Boolean).map((a) => Object.assign({}, a, { t: (a.t || 0) + ms })); }
function sc(title, steps, o) { return Object.assign({ title, steps }, o || {}); }
function ex(title, steps, o) { return Object.assign({ title, steps, ex: true }, o || {}); }

const tx = (id, x, y, text, o) => Object.assign({ a: 'text', id, x, y, text }, o);
const bx = (id, x, y, w, h, title, text, o) => Object.assign({ a: 'box', id, x, y, w, h, title, text }, o);
const blk = (id, x, y, w, h, g, text, o) => Object.assign({ a: 'block', id, x, y, w, h, g, text }, o);
const chip = (id, x, y, text, g, o) => Object.assign({ a: 'chip', id, x, y, text, g }, o);
const jr = (id, x, y, dr, cr, o) => Object.assign({ a: 'jr', id, x, y, dr, cr }, o);
const ta = (id, x, y, name, l, r, o) => Object.assign({ a: 't', id, x, y, name, l, r }, o);
const tad = (id, side, text, o) => Object.assign({ a: 'tadd', id, side, text }, o);
const tb = (id, x, y, cols, head, rows, o) => Object.assign({ a: 'tbl', id, x, y, cols, head, rows }, o);
const ce = (id, row, c, text, o) => Object.assign({ a: 'cell', id, row, c, text }, o);
const ad = (id, cells, o) => Object.assign({ a: 'addrow', id, cells }, o);
const hl = (id, row, c, o) => Object.assign({ a: 'hl', id, row, c }, o);
const un = (id) => ({ a: 'unhl', id });
const ar = (id, from, to, o) => Object.assign({ a: 'arrow', id, from, to }, o);
const rg = (id, x, y, w, h, o) => Object.assign({ a: 'ring', id, x, y, w, h }, o);
const sp = (id, x, y, text, o) => Object.assign({ a: 'stamp', id, x, y, text }, o);
const dl = (...ids) => ({ a: 'del', ids: ids.flat() });
const cl = (...keep) => ({ a: 'clear', keep: keep.flat() });
const mv = (id, x, y, o) => Object.assign({ a: 'move', id, x, y }, o);
const st = (id, text, o) => Object.assign({ a: 'set', id, text }, o);
const fl = (id, x, y, items, o) => Object.assign({ a: 'flow', id, x, y, items }, o);
const fo = (id, i, o) => Object.assign({ a: 'flowon', id, i }, o);
const tl = (id, x, y, w, n, labels, o) => Object.assign({ a: 'tl', id, x, y, w, n, labels }, o);
const seg = (id, sid, from, to, label, color, o) => Object.assign({ a: 'tlseg', id, sid, from, to, label, color }, o);
const mark = (id, atv, label, color) => ({ a: 'tlmark', id, at: atv, label, color });
const dim = (...ids) => ({ a: 'cls', id: ids.flat(), add: 'dim' });
const undim = (...ids) => ({ a: 'cls', id: ids.flat(), rm: 'dim' });
const fly = (from, to, text) => ({ a: 'fly', from, to, text });

// オープニングの表紙
function cover(no, title, sub) {
  return [
    tx('cv-no', 0, 200, no, { w: 1280, align: 'center', cls: 'small', color: '#2563c9', bold: true, fx: 'fade' }),
    tx('cv-t', 0, 250, title, { w: 1280, align: 'center', cls: 'huge', fx: 'zoom' }),
    tx('cv-s', 140, 370, sub, { w: 1000, align: 'center', size: 26, color: '#5b6475', t: 400 }),
  ];
}
// 色
const C = { as: '#2563c9', li: '#d23f3f', eq: '#23915a', ex: '#e07a10', re: '#8b45d0', mi: '#6b7a99', ac: '#ff8a1c', ink: '#1d2740', gy: '#94a3b8' };
