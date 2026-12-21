"""ナレーション音声を作る（edge-tts / ja-JP-NanamiNeural）

使い方:  node tools/dump.js  →  python tools/build_audio.py
tools/lines.json の各セリフを audio/{key}.mp3 に保存（既存は作り直さない）。
あわせて js/durations.js（各セリフの秒数）を書き出す。
"""
import asyncio, json, os, sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio')
VOICE = 'ja-JP-NanamiNeural'
BYTES_PER_SEC = 6000  # 48kbps mono mp3
os.makedirs(OUT, exist_ok=True)

lines = json.load(open(os.path.join(ROOT, 'tools', 'lines.json'), encoding='utf-8'))
todo = [(k, t) for k, t in lines.items() if not os.path.exists(os.path.join(OUT, k + '.mp3'))]
print(f'{len(lines)} lines, {len(todo)} to make', flush=True)
sem = asyncio.Semaphore(6)
done = 0
failed = []


async def make(key, text):
    global done
    async with sem:
        for attempt in range(5):
            try:
                audio = bytearray()
                async for ch in edge_tts.Communicate(text, VOICE, rate='+5%').stream():
                    if ch['type'] == 'audio':
                        audio += ch['data']
                if not audio:
                    raise RuntimeError('empty audio')
                tmp = os.path.join(OUT, key + '.tmp')
                open(tmp, 'wb').write(audio)
                os.replace(tmp, os.path.join(OUT, key + '.mp3'))
                break
            except Exception as e:  # noqa
                if attempt == 4:
                    failed.append(key)
                    print('  FAILED', text[:30], e, file=sys.stderr, flush=True)
                    return
                await asyncio.sleep(2 + attempt * 4)
    done += 1
    if done % 50 == 0:
        print(f'  {done}/{len(todo)}', flush=True)


async def main():
    await asyncio.gather(*(make(k, t) for k, t in todo))
    print(f'done {done}, failed {len(failed)}', flush=True)

asyncio.run(main())

dur = {}
for k in lines:
    p = os.path.join(OUT, k + '.mp3')
    if os.path.exists(p):
        dur[k] = round(os.path.getsize(p) / BYTES_PER_SEC, 2)
with open(os.path.join(ROOT, 'js', 'durations.js'), 'w', encoding='utf-8') as f:
    f.write('window.BOKI_DUR = ' + json.dumps(dur, separators=(',', ':')) + ';\n')
print('durations:', len(dur), 'total min:', round(sum(dur.values()) / 60, 1))
