/* ナレーション文 → 読み上げ用テキスト と 音声ファイル名(key) */
(function (root) {
  'use strict';
  function cyrb53(str, seed) {
    seed = seed || 0;
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  // 読み間違えやすい簿記用語（長いものから順に置きかえる）
  const READ = [
    ['定額資金前渡法', 'ていがくしきんまえわたしほう'],
    ['先入先出法', 'さきいれさきだしほう'],
    ['商品有高帳', 'しょうひんありだかちょう'],
    ['有高帳', 'ありだかちょう'],
    ['貸倒引当金戻入', 'かしだおれひきあてきんもどしいれ'],
    ['戻入', 'もどしいれ'],
    ['諸口', 'しょくち'],
    ['8桁', 'はちけた'],
    ['大問', 'だいもん'],
    ['払出', 'はらいだし'],
    ['受入', 'うけいれ'],
    ['小口係', 'こぐちがかり'],
    ['小口現金', 'こぐちげんきん'],
    ['後T/B', 'あとティービー'],
    ['前T/B', 'まえティービー'],
    ['T/B', 'ティービー'],
    ['B/S', 'ビーエス'],
    ['P/L', 'ピーエル'],
    ['仕訳日計表', 'しわけにっけいひょう'],
    ['人名勘定', 'じんめいかんじょう'],
    ['期首', 'きしゅ'],
    ['借方', 'かりかた'],
    ['貸方', 'かしかた'],
    ['仕訳', 'しわけ'],
    ['〜', 'から'],
  ];
  function speechText(s) {
    s = String(s || '')
      .replace(/\{([^|}]*)\|([^}]*)\}/g, '$2')
      .replace(/\*\*|==|\[\[|\]\]/g, '')
      .replace(/\n/g, '');
    for (const [a, b] of READ) s = s.split(a).join(b);
    return s;
  }
  function subText(s) {
    return String(s || '').replace(/\{([^|}]*)\|([^}]*)\}/g, '$1');
  }
  const api = { cyrb53, speechText, subText, key: (s) => cyrb53(speechText(s)) };
  root.BOKIKEY = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
