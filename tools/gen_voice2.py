# Vyvolávač s emocemi: věta se skládá z kousků s různou výškou a protažením (jako v TV:
# „One hundred … and EIGHTYYY!“), čím vyšší skóre, tím víc emocí. Volitelně silný chrapot.
# Použití: python tools/gen_voice2.py <balíček> <hlas> <rychlost%> <výška Hz> <chrapot 0-1.5> [jen,tyto,soubory]
import asyncio, os, sys, subprocess, tempfile
import edge_tts, imageio_ffmpeg

PACK, VOICE = sys.argv[1], sys.argv[2]
RATE, PITCH, RASP = int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])
ONLY = sys.argv[6].split(',') if len(sys.argv) > 6 and sys.argv[6] else None
# EMO = násobek emocí (výška a protažení), ARENA = 1 přidá přebuzený mikrofon a ozvěnu haly
EMO = float(os.environ.get('EMO', '1')); ARENA = os.environ.get('ARENA') == '1'
FF = imageio_ffmpeg.get_ffmpeg_exe()
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voice', PACK)
TMP = tempfile.mkdtemp(prefix='voice_')
os.makedirs(OUT, exist_ok=True)

ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
def u100(n): return ONES[n] if n < 20 else TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')
def en(n):
    if n < 100: return u100(n)
    h, r = divmod(n, 100)
    return ONES[h] + ' hundred' + (' and ' + u100(r) if r else '')

# kousek = (text, rychlost%, výška Hz, protažení <1 = pomaleji, mezera po kousku s)
def score_parts(n):
    if n == 180: return [('One hundred', -12, 4, 0.95, 0.35), ('and eighty!', -30, 20, 0.72, 0)]
    if n >= 100:
        h, r = divmod(n, 100)
        e = 4 + (n - 100) * 0.12  # 100 -> +4 Hz, 170 -> +12 Hz
        lead = ONES[h] + ' hundred'
        if not r: return [(lead + '!', -12, int(e), 0.85, 0)]
        return [(lead, -6, 2, 1.0, 0.12), ('and ' + u100(r) + '!', -16, int(e), 0.86, 0)]
    if n >= 60: return [(u100(n) + '!', -8, 5, 0.9, 0)]
    if n == 0: return [('No score.', -4, -2, 1.0, 0)]
    if n >= 26: return [(u100(n) + '.', -4, 2, 0.97, 0)]
    return [(u100(n) + '.', 0, -1, 1.0, 0)]

ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh']
jobs = [(f'n{n}', score_parts(n)) for n in range(181)]
jobs += [(f'r{n}', [('You require', -2, -2, 1.0, 0.08), (en(n) + '.', -10, 3, 0.92, 0)]) for n in range(2, 171)]
for i, o in enumerate(ORD):
    jobs.append((f'leg{i + 1}', [('Game shot!', -14, 10, 0.85, 0.15), (f'And the {o} leg!', -8, 4, 0.95, 0)]))
    jobs.append((f'set{i + 1}', [('Game shot!', -14, 10, 0.85, 0.15), (f'And the {o} set!', -10, 6, 0.92, 0)]))
jobs += [('match', [('Game shot!', -18, 14, 0.8, 0.2), ('And the match!', -18, 12, 0.8, 0)]),
         ('noscore', [('No score.', -4, -2, 1.0, 0)]), ('gameon', [('Game on!', -10, 8, 0.85, 0)]), ('legstart', [('Game on!', -10, 8, 0.85, 0)]),
         ('bullup', [('Bull up,', -6, 2, 0.95, 0.1), ('for the throw.', -4, 0, 1.0, 0)]), ('tothrow', [('to throw first.', -4, 0, 1.0, 0)]),
         ('tiebreak', [('Tie break!', -10, 6, 0.9, 0.2), ('Must win by two clear legs.', -4, 0, 1.0, 0)])]
if ONLY: jobs = [j for j in jobs if j[0] in ONLY]

TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
def ff(args): subprocess.run([FF, '-y', '-loglevel', 'error', *args], check=True)

def build(key, raws, parts, dst):
    ins, flt = [], ''
    for i, (raw, (_, _, _, tempo, gap)) in enumerate(zip(raws, parts)):
        ins += ['-i', raw]
        t2 = max(0.55, 1 - (1 - tempo) * EMO)
        flt += f'[{i}:a]aformat=sample_fmts=fltp:channel_layouts=mono,aresample=24000,{TRIM},atempo={t2:.3f},apad=pad_dur={gap}[p{i}];'
    flt += ''.join(f'[p{i}]' for i in range(len(raws))) + f'concat=n={len(raws)}:v=0:a=1,adelay=60[v];'
    a = RASP
    if a > 0:
        flt += (f'[v]asplit=3[a][b][c];anoisesrc=color=pink:amplitude=1:sample_rate=24000:duration=15[n];'
                f'[b][n]amultiply,highpass=f=700,lowpass=f=4500,volume={1.7 * a:.2f}[g];'
                f'[c]volume={3 + 5 * a:.1f},asoftclip=type=tanh,volume={0.3 * a:.2f}[d];'
                f'[a][g][d]amix=inputs=3:duration=first:normalize=0,tremolo=f=38:d={min(0.45, 0.25 * a):.2f},'
                f'equalizer=f=110:t=q:w=1:g={2 + 3 * a:.1f},equalizer=f=2400:t=q:w=1.2:g=2.5'
                + (',volume=2.2,asoftclip=type=atan,aecho=0.85:0.6:70|140:0.22|0.12' if ARENA else '') + ',alimiter=limit=0.9[o]')
    else: flt += '[v]alimiter=limit=0.9[o]'
    ff([*ins, '-filter_complex', flt, '-map', '[o]', '-ac', '1', '-ar', '24000', '-b:a', '48k', dst])

async def one(sem, key, parts):
    dst = os.path.join(OUT, key + '.mp3')
    if os.path.exists(dst) and os.path.getsize(dst) > 0 and not ONLY: return
    async with sem:
        for attempt in range(3):
            try:
                raws = []
                for i, (text, r, p, _, _) in enumerate(parts):
                    raw = os.path.join(TMP, f'{key}_{i}.mp3')
                    await edge_tts.Communicate(text, VOICE, rate=f'{RATE + int(r * EMO):+d}%', pitch=f'{PITCH + int(p * EMO):+d}Hz').save(raw)
                    raws.append(raw)
                await asyncio.to_thread(build, key, raws, parts, dst)
                return
            except Exception as e:
                err = e; await asyncio.sleep(1 + attempt)
        print('FAIL', key, err)

async def main():
    sem = asyncio.Semaphore(6)
    await asyncio.gather(*(one(sem, *j) for j in jobs))
asyncio.run(main())
print(len(jobs), 'clips ->', OUT)
