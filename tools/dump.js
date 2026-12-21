// 全レッスンのナレーションを集めて tools/lines.json に書き出す
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const K = require(path.join(ROOT, 'js', 'key.js'));
const ctx = { window: {}, console };
ctx.window = ctx; vm.createContext(ctx);
const files = ['lessons/_lib.js', ...fs.readdirSync(path.join(ROOT, 'lessons')).filter((f) => /^l\d+\.js$/.test(f)).sort().map((f) => 'lessons/' + f)];
for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const lines = {};
let n = 0, chars = 0;
for (const L of ctx.BOKI.lessons) {
  let ln = 0;
  for (const sc of L.scenes) for (const st of sc.steps) {
    const s = K.speechText(st.say);
    if (!s) continue;
    lines[K.cyrb53(s)] = s; n++; ln++; chars += s.length;
    if (!Array.isArray(st.do)) console.warn('bad do', L.id, st.say);
    for (const a of st.do) if (!a || !a.a) console.warn('bad action', L.id, sc.title, JSON.stringify(a));
  }
  console.log(L.id, L.scenes.length + ' scenes', ln + ' lines');
}
fs.writeFileSync(path.join(__dirname, 'lines.json'), JSON.stringify(lines, null, 0));
console.log('total', n, 'lines,', Object.keys(lines).length, 'unique,', chars, 'chars');
