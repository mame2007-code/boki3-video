/* 動画プレイヤー：ナレーション音声に合わせて黒板を動かす */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const LESSONS = window.BOKI.lessons.slice().sort((a, b) => a.no - b.no);
  const DUR = window.BOKI_DUR || {};
  const K = window.BOKIKEY;
  const PKEY = 'boki3v.prog';
  const SKEY = 'boki3v.set';

  const prog = JSON.parse(localStorage.getItem(PKEY) || '{}');
  const set = Object.assign({ rate: 1, subs: true }, JSON.parse(localStorage.getItem(SKEY) || '{}'));
  const saveSet = () => localStorage.setItem(SKEY, JSON.stringify(set));

  // ---- 時間の見積もり ----
  function lineSec(say) {
    const s = K.speechText(say);
    if (!s) return 0;
    const k = K.cyrb53(s);
    return DUR[k] != null ? DUR[k] : s.length / 7.2;
  }
  function stepSec(st) {
    let maxT = 0;
    (st.do || []).forEach((a) => (maxT = Math.max(maxT, (a.t || 0) / 1000 + 0.5)));
    return Math.max(lineSec(st.say), maxT) + (st.hold || 450) / 1000 + 0.25;
  }
  function lessonInfo(L) {
    if (L._info) return L._info;
    const flat = [];
    const sceneStart = [];
    let t = 0;
    L.scenes.forEach((sc, si) => {
      sceneStart.push(flat.length);
      sc.steps.forEach((st, ti) => {
        const d = stepSec(st);
        flat.push({ si, ti, st, t0: t, d });
        t += d;
      });
    });
    return (L._info = { flat, sceneStart, total: t });
  }
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // =========================================================
  //  ホーム
  // =========================================================
  function renderHome() {
    const parts = [
      ['全体', 'まずは地図を手に入れよう', 'all'],
      ['大問2', '帳簿・伝票・試算表 ── 記録のしくみ', 'q2'],
      ['大問3', '決算 ── 1年のしめくくり', 'q3'],
      ['まとめ', '用語の総ふりかえり', 'end'],
    ];
    let html = `
      <div class="hero"><div class="deco">簿</div>
        <div class="eyebrow">日商簿記3級　予習ムービー</div>
        <h1>大問2・大問3 まるごとイメージ講座</h1>
        <p>仕訳の次は「記録をまとめる」番です。テキストを読む前に、全体のイメージと重要用語を、動く図解とナレーションでつかみましょう。</p>
      </div>
      <div class="howto">
        <div><b>① 1講ずつ見る</b>テキストのその範囲を読む前に、対応する講を1本見ておくと、読むスピードがぐっと上がります。</div>
        <div><b>② 例題で止まって考える</b>例題では動画が自動で一時停止します。紙とペンで解いてから ▶ を押しましょう。</div>
        <div><b>③ 用語集でふりかえる</b>各講の重要用語は動画の横（スマホでは下）の一覧と「用語集」にまとまっています。スマホでは ⛶ の全画面がおすすめです。</div>
      </div>
      <div class="legend">
        <span style="background:var(--as)">資産</span><span style="background:var(--li)">負債</span><span style="background:var(--eq)">純資産</span><span style="background:var(--ex)">費用</span><span style="background:var(--re)">収益</span><span style="background:var(--mi)">資産のマイナス（評価勘定）</span>
      </div>`;
    for (const [name, sub, key] of parts) {
      const ls = LESSONS.filter((l) => l.part === key);
      if (!ls.length) continue;
      html += `<div class="part"><h2>${name}</h2><span>${sub}</span></div><div class="cards">`;
      for (const L of ls) {
        const info = lessonInfo(L);
        const p = prog[L.id] || {};
        const pct = p.max != null ? Math.round(((p.max + 1) / info.flat.length) * 100) : 0;
        const exN = L.scenes.filter((s) => s.ex).length;
        html += `<button class="card ${p.done ? 'done' : ''}" data-id="${L.id}">
          <div class="no">${L.no === 0 ? '序' : '第' + L.no + '<br>講'}</div>
          <div style="flex:1">
            <h3>${L.title}</h3><p>${L.sub}</p>
            <div class="meta"><span>約${Math.max(1, Math.round(info.total / 60))}分</span><span>${L.scenes.length}シーン</span>${exN ? `<span>例題 ${exN}</span>` : ''}<span>用語 ${(L.terms || []).length}</span>${p.done ? '<span style="color:#23915a">✔ 視聴済み</span>' : ''}</div>
            <div class="bar"><i style="width:${pct}%"></i></div>
          </div></button>`;
      }
      html += '</div>';
    }
    const total = LESSONS.reduce((a, L) => a + lessonInfo(L).total, 0);
    html += `<div class="links"><button class="btn" id="goTerms">📖 重要用語集</button><span style="align-self:center;color:#5b6475;font-size:14px">全${LESSONS.length}本・合計 約${Math.round(total / 60)}分</span></div>`;
    $('#home').innerHTML = html;
    $('#home').querySelectorAll('.card').forEach((c) => (c.onclick = () => (location.hash = '#/' + c.dataset.id)));
    $('#goTerms').onclick = () => (location.hash = '#/terms');
  }

  function renderTerms() {
    let html = `<button class="btn sub" onclick="location.hash='#/'">← 一覧へ</button><h1>重要用語集</h1>
      <input class="tsearch" placeholder="用語をさがす（例：諸口、前払、引当金）">`;
    for (const L of LESSONS) {
      if (!(L.terms || []).length) continue;
      html += `<div class="tgroup"><h2>${L.no === 0 ? '序' : '第' + L.no + '講'}　${L.title}</h2>`;
      for (const [t, d] of L.terms) html += `<div class="term"><b>${t}</b><div>${E.md(d)}</div></div>`;
      html += '</div>';
    }
    $('#terms').innerHTML = html;
    $('.tsearch').oninput = (e) => {
      const q = e.target.value.trim();
      document.querySelectorAll('.term').forEach((n) => n.classList.toggle('hidden', q && !n.textContent.includes(q)));
      document.querySelectorAll('.tgroup').forEach((g) => g.classList.toggle('hidden', !g.querySelector('.term:not(.hidden)')));
    };
  }

  // =========================================================
  //  プレイヤー
  // =========================================================
  const P = { L: null, info: null, i: 0, playing: false, inStep: false, done: false, token: 0, waiters: [], audio: new Audio() };

  function setRate(r) {
    set.rate = r; saveSet();
    E.rate = r;
    P.audio.playbackRate = r;
  }

  function openLesson(id) {
    const L = LESSONS.find((l) => l.id === id);
    if (!L) return (location.hash = '#/');
    stopAll();
    P.L = L;
    P.info = lessonInfo(L);
    P.i = 0; P.done = false;
    $('#pTitle').innerHTML = `<small>${L.no === 0 ? '序' : '第' + L.no + '講'}</small>${L.title}`;
    // シーン一覧
    let sh = '<h4>シーン</h4>';
    L.scenes.forEach((sc, si) => {
      const f = P.info.flat[P.info.sceneStart[si]];
      sh += `<button class="scn ${sc.ex ? 'ex' : ''}" data-si="${si}"><small>${mmss(f.t0)}</small>${sc.title}</button>`;
    });
    sh += '<div class="tl-terms"><h4>この講の重要用語</h4>' + (L.terms || []).map(([t, d]) => `<div><b>${t}</b>${E.md(d)}</div>`).join('') + '</div>';
    $('#pSide').innerHTML = sh;
    $('#pSide').querySelectorAll('.scn').forEach((b) => (b.onclick = () => seek(P.info.sceneStart[+b.dataset.si])));
    buildProgress();
    enter(0, false);
    showSub(0);
    updateUI();
    // スタート画面
    const p = prog[L.id];
    const ov = $('#bigplay');
    ov.classList.remove('hidden');
    const resume = p && p.max > 2 && !p.done ? p.max : 0;
    ov.innerHTML = resume
      ? `<div class="ov" style="background:#fff;border-radius:18px;padding:24px 30px;text-align:center;color:#1d2740"><h3 style="margin:0 0 12px">${L.title}</h3><button class="btn" id="bpResume">▶ 続きから（${mmss(P.info.flat[resume].t0)}〜）</button><button class="btn sub" id="bpStart">はじめから</button></div>`
      : '<span>▶</span>';
    ov.onclick = (e) => {
      if (resume && e.target.id === 'bpResume') { ov.classList.add('hidden'); playAt(resume); }
      else if (!resume || e.target.id === 'bpStart') { ov.classList.add('hidden'); playAt(0); }
    };
  }

  function setHeader(si, anim) {
    const sc = P.L.scenes[si];
    const stage = $('#stage');
    stage.classList.toggle('noshead', !!sc.nohead);
    $('#sLno').textContent = P.L.no === 0 ? '序' : '第' + P.L.no + '講';
    const stt = $('#sTitle');
    stt.textContent = sc.title;
    stt.classList.remove('anim');
    if (anim) { void stt.offsetWidth; stt.classList.add('anim'); }
    $('#sPart').textContent = sc.ex ? '例題' : P.L.partLabel || '';
    $('#pSide').querySelectorAll('.scn').forEach((b) => b.classList.toggle('cur', +b.dataset.si === si));
  }

  // ステップ i の状態をつくる（i より前は一瞬で、i は animate なら動かす）
  function enter(i, animate) {
    E.cancel();
    const f = P.info.flat[i];
    const stage = $('#stage');
    stage.classList.add('instant');
    E.clear();
    setHeader(f.si, animate && P.info.sceneStart[f.si] === i);
    for (let k = P.info.sceneStart[f.si]; k < i; k++) E.run(P.info.flat[k].st.do, true);
    if (!animate) E.run(f.st.do, true);
    void stage.offsetWidth;
    stage.classList.remove('instant');
    return animate ? E.run(f.st.do, false) : 0;
  }

  function showSub(i) {
    const st = P.info.flat[i].st;
    $('#subs').innerHTML = '<div>' + E.md(K.subText(st.say)) + '</div>';
    fitSub();
  }
  // 全画面の字幕は2行の帯に収まるまで文字を小さくする
  function fitSub() {
    const el = $('#subs');
    el.style.fontSize = '';
    if (!cine.on || !cine.subs() || !el.firstElementChild) return;
    let fs = parseFloat(getComputedStyle(el).fontSize);
    while (fs > 10 && el.firstElementChild.offsetHeight > el.clientHeight) el.style.fontSize = (fs -= 0.5) + 'px';
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms / set.rate));
  function waitPlaying(tok) {
    if (P.playing || tok !== P.token) return Promise.resolve();
    return new Promise((r) => P.waiters.push(r));
  }
  function wake() { const w = P.waiters; P.waiters = []; w.forEach((r) => r()); }

  function stopAudio() {
    const a = P.audio;
    a.onended = a.onerror = null;
    a.pause();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function stopAll() {
    P.token++;
    P.inStep = false;
    stopAudio();
    if (E.stage) E.cancel();
    wake();
  }

  function speak(say, tok) {
    return new Promise((res) => {
      const s = K.speechText(say);
      if (!s) return res();
      const key = K.cyrb53(s);
      const a = P.audio;
      let fin = false;
      const end = () => { if (!fin) { fin = true; res(); } };
      a.onended = end;
      a.onerror = () => { if (tok === P.token) tts(s, tok).then(end); else end(); };
      a.src = 'audio/' + key + '.mp3';
      a.playbackRate = set.rate;
      a.defaultPlaybackRate = set.rate;
      if (P.playing) a.play().catch((e) => { if (e.name === 'NotAllowedError') pause(); });
    });
  }
  // 音声ファイルがないときはブラウザの読み上げ
  function tts(s, tok) {
    return new Promise((res) => {
      if (!window.speechSynthesis) return setTimeout(res, (s.length / 7) * 1000);
      P.ttsMode = true;
      const u = new SpeechSynthesisUtterance(s);
      u.lang = 'ja-JP';
      u.rate = 1.05 * set.rate;
      const v = speechSynthesis.getVoices().find((v) => /ja/i.test(v.lang) && /Nanami|Natural|Online/i.test(v.name)) ||
        speechSynthesis.getVoices().find((v) => /ja/i.test(v.lang));
      if (v) u.voice = v;
      u.onend = u.onerror = () => { P.ttsMode = false; res(); };
      speechSynthesis.speak(u);
      if (!P.playing) speechSynthesis.pause();
    });
  }

  async function runStep(i, tok, rebuild) {
    const info = P.info;
    const f = info.flat[i];
    P.i = i; P.done = false; P.inStep = true;
    $('#think').classList.add('hidden');
    let maxT;
    if (rebuild) maxT = enter(i, true);
    else {
      if (info.sceneStart[f.si] === i) {
        E.cancel();
        $('#stage').classList.add('instant');
        E.clear();
        void $('#stage').offsetWidth;
        $('#stage').classList.remove('instant');
        setHeader(f.si, true);
      }
      maxT = E.run(f.st.do, false);
    }
    showSub(i);
    updateUI();
    await Promise.all([speak(f.st.say, tok), sleep(maxT)]);
    if (tok !== P.token) return;
    await waitPlaying(tok);
    if (tok !== P.token) return;
    await sleep(f.st.hold || 450);
    if (tok !== P.token) return;
    await waitPlaying(tok);
    if (tok !== P.token) return;
    P.inStep = false;
    P.done = true;
    saveProg(i);
    if (f.st.pause) {
      P.playing = false;
      $('#think').classList.remove('hidden');
      updateUI();
      return;
    }
    if (i + 1 >= info.flat.length) return finish();
    runStep(i + 1, tok, false);
  }

  function saveProg(i) {
    const id = P.L.id;
    const p = prog[id] || (prog[id] = { max: 0 });
    p.max = Math.max(p.max || 0, i);
    if (i >= P.info.flat.length - 1) p.done = true;
    localStorage.setItem(PKEY, JSON.stringify(prog));
  }

  function finish() {
    P.playing = false;
    P.inStep = false;
    updateUI();
    const idx = LESSONS.indexOf(P.L);
    const next = LESSONS[idx + 1];
    const ov = $('#endov');
    ov.classList.remove('hidden');
    ov.innerHTML = `<div class="ov"><h3>${P.L.no === 0 ? '序' : '第' + P.L.no + '講'}　おつかれさまでした！</h3>
      <div style="font-size:15px;color:#5b6475;margin-bottom:10px">右の「重要用語」を見ながら、テキストの対応範囲に進みましょう。</div>
      <button class="btn sub" id="eReplay">もう一度見る</button>
      ${next ? `<button class="btn" id="eNext">次へ：${next.title} ▶</button>` : ''}
      <button class="btn sub" id="eHome">一覧へ</button></div>`;
    $('#eReplay').onclick = () => { ov.classList.add('hidden'); playAt(0); };
    if (next) $('#eNext').onclick = () => { ov.classList.add('hidden'); location.hash = '#/' + next.id; };
    $('#eHome').onclick = () => { ov.classList.add('hidden'); location.hash = '#/'; };
  }

  function playAt(i) {
    stopAll();
    $('#endov').classList.add('hidden');
    $('#bigplay').classList.add('hidden');
    P.playing = true;
    runStep(i, P.token, true);
  }

  function play() {
    if (P.playing) return;
    $('#bigplay').classList.add('hidden');
    if (P.inStep) {
      P.playing = true;
      if (P.ttsMode) speechSynthesis.resume();
      else if (P.audio.src && !P.audio.ended) P.audio.play().catch(() => {});
      wake();
      updateUI();
      return;
    }
    if (P.done) {
      if (P.i + 1 >= P.info.flat.length) return playAt(0);
      stopAll();
      P.playing = true;
      runStep(P.i + 1, P.token, false);
    } else playAt(P.i);
    updateUI();
  }
  function pause() {
    P.playing = false;
    P.audio.pause();
    if (window.speechSynthesis && P.ttsMode) speechSynthesis.pause();
    updateUI();
  }
  function toggle() { P.playing ? pause() : play(); }

  function seek(i) {
    i = Math.max(0, Math.min(P.info.flat.length - 1, i));
    $('#endov').classList.add('hidden');
    $('#think').classList.add('hidden');
    $('#bigplay').classList.add('hidden');
    const wasPlaying = P.playing;
    stopAll();
    if (wasPlaying) { P.playing = true; runStep(i, P.token, true); }
    else { P.i = i; P.done = false; enter(i, false); showSub(i); updateUI(); }
  }

  // ---- 進行バー ----
  function buildProgress() {
    const pr = $('#prog');
    const tot = P.info.total;
    let h = '<div class="track"></div><div class="fill"></div>';
    P.info.sceneStart.forEach((k, si) => { if (si) h += `<div class="sep" style="left:${(P.info.flat[k].t0 / tot) * 100}%"></div>`; });
    h += '<div class="knob"></div><div class="tip hidden"></div>';
    pr.innerHTML = h;
    const at = (e) => {
      const r = pr.getBoundingClientRect();
      const t = (E.rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width) * tot;
      let i = 0;
      P.info.flat.forEach((f, k) => { if (f.t0 <= t) i = k; });
      return i;
    };
    pr.onclick = (e) => seek(at(e));
    pr.onmousemove = (e) => {
      const i = at(e), f = P.info.flat[i];
      const tip = pr.querySelector('.tip');
      tip.classList.remove('hidden');
      tip.style.left = ((f.t0 / tot) * 100) + '%';
      tip.textContent = mmss(f.t0) + '　' + P.L.scenes[f.si].title;
    };
    pr.onmouseleave = () => pr.querySelector('.tip').classList.add('hidden');
  }
  function updateUI() {
    if (!P.info) return;
    const f = P.info.flat[P.i];
    const pct = (f.t0 / P.info.total) * 100;
    $('#prog .fill').style.width = pct + '%';
    $('#prog .knob').style.left = pct + '%';
    $('#bPlay').textContent = P.playing ? '❚❚' : '▶';
    $('#time').textContent = `${mmss(f.t0)} / ${mmss(P.info.total)}`;
  }

  // ---- 画面の大きさ ----
  function fit() {
    if (cine.on) cine.layout();
    const w = $('.stage-wrap').clientWidth;
    $('#stage').style.transform = `scale(${w / 1280})`;
    fitSub();
  }

  // ---- 全画面 ----
  // 見た目は CSS（body.cine）で画面いっぱいにする。使える端末ではブラウザ本体の全画面も重ねる。
  // iPhone は本体の全画面が使えないので CSS だけ。スマホを縦に持っているときは90度回して表示する。
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const isTouch = () => matchMedia('(pointer: coarse)').matches;
  const cine = {
    on: false, timer: 0,
    subs() { return set.cineSubs != null ? set.cineSubs : set.subs && !isTouch(); },
    layout() {
      const vw = window.innerWidth, vh = window.innerHeight;
      const rot = vh > vw && vw < 700;
      const W = rot ? vh : vw, H = rot ? vw : vh;
      const pl = $('.pleft');
      E.rot = rot;
      pl.classList.toggle('rot', rot);
      const fs = Math.max(14, Math.min(28, W / 48));
      const sh = this.subs() ? Math.round(fs * 1.45 * 2 + 10) : 0; // 字幕の帯（2行ぶん）
      const v = { '--vw': vw, '--cw': W, '--ch': H, '--sw': Math.floor(Math.min(W, ((H - sh) * 16) / 9)), '--sh': sh, '--sfs': fs };
      for (const k in v) pl.style.setProperty(k, v[k] + 'px');
    },
    ui(show) {
      clearTimeout(this.timer);
      document.body.classList.toggle('ui-on', show);
      if (show) this.timer = setTimeout(() => this.ui(false), 3500);
    },
    enter() {
      if (this.on) return;
      this.on = true;
      document.body.classList.add('cine');
      subsUI(); fit(); this.ui(true);
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) return;
      // Android：本体の全画面にしたら横向きに固定（できない端末は何もしない）
      const lock = () => { try { if (isTouch() && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
      try { const r = req.call(el); if (r && r.then) r.then(lock).catch(() => {}); else lock(); } catch (e) {}
    },
    exit() {
      if (!this.on) return;
      this.on = false;
      E.rot = false;
      clearTimeout(this.timer);
      document.body.classList.remove('cine', 'ui-on');
      $('.pleft').classList.remove('rot');
      if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      subsUI(); fit();
    },
    toggle() { this.on ? this.exit() : this.enter(); },
  };
  function subsUI() {
    const on = cine.on ? cine.subs() : set.subs;
    $('#subs').classList.toggle('off', !on);
    $('#bSubs').classList.toggle('on', on);
  }

  // ---- ルーティング ----
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    $('#home').classList.add('hidden');
    $('#terms').classList.add('hidden');
    $('#player').classList.add('hidden');
    if (/^L\d+$/.test(h)) {
      $('#player').classList.remove('hidden');
      fit();
      openLesson(h);
    } else {
      cine.exit();
      stopAll();
      P.playing = false;
      if (h === 'terms') { renderTerms(); $('#terms').classList.remove('hidden'); }
      else { renderHome(); $('#home').classList.remove('hidden'); }
      window.scrollTo(0, 0);
    }
  }

  function init() {
    E.init($('#stage'));
    setRate(set.rate);
    $('#rate').value = String(set.rate);
    subsUI();
    $('#bPlay').onclick = toggle;
    $('#bPrev').onclick = () => seek(P.i - (P.inStep || !P.done ? 1 : 0));
    $('#bNext').onclick = () => seek(P.i + 1);
    $('#bBack').onclick = () => (location.hash = '#/');
    $('#bFull').onclick = () => cine.toggle();
    $('#bExit').onclick = () => cine.exit();
    $('#bBack2').onclick = () => (location.hash = '#/');
    $('#bSubs').onclick = () => {
      if (cine.on) set.cineSubs = !cine.subs(); else set.subs = !set.subs;
      saveSet(); subsUI(); fit();
    };
    $('#rate').onchange = (e) => setRate(+e.target.value);
    $('#think').onclick = play;
    $('.pleft').addEventListener('click', (e) => {
      if (e.target.closest('.overlay,.bigplay')) return;
      if (e.target.closest('.prog,.ctrl,#bExit')) { if (cine.on) cine.ui(true); return; }
      // 全画面のタッチ操作では、タップ＝ボタンの表示・非表示（再生は ▶ で）
      if (cine.on && (e.pointerType === 'touch' || isTouch())) return cine.ui(!document.body.classList.contains('ui-on'));
      if (cine.on || e.target.closest('.stage-wrap')) toggle();
    });
    $('.pleft').addEventListener('mousemove', () => { if (cine.on && !isTouch()) cine.ui(true); });
    document.addEventListener('keydown', (e) => {
      if ($('#player').classList.contains('hidden') || e.target.tagName === 'INPUT') return;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') seek(P.i + 1);
      else if (e.key === 'ArrowLeft') seek(P.i - 1);
      else if (e.key === 'f') $('#bFull').click();
      else if (e.key === 'c') $('#bSubs').click();
      else if (e.key === 'Escape') cine.exit();
    });
    new ResizeObserver(fit).observe($('.stage-wrap'));
    const onFs = () => { if (!fsEl()) cine.exit(); setTimeout(fit, 50); };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', () => setTimeout(fit, 300));
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (window.speechSynthesis) speechSynthesis.getVoices();
    window.addEventListener('hashchange', route);
    route();
  }
  window.PLAYER = { P, seek, play, pause, lessonInfo };
  document.addEventListener('DOMContentLoaded', init);
})();
