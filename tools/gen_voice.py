# Předgeneruje balíček hlášek vyvolávače neuronovým hlasem (edge-tts) do voice/<balíček>/*.mp3
# Použití: python tools/gen_voice.py <balíček> <hlas> [rychlost%] [výška Hz] [chrapot 0-1]
#   např. python tools/gen_voice.py thomas en-GB-ThomasNeural -14 -14 0.6
# Chrapot = úprava přes ffmpeg (pip install imageio-ffmpeg): šum tvarovaný hlasem + jemné přebuzení + basy.
# Pak balíček zapsat do voice/packs.json.
import asyncio, os, sys, subprocess, tempfile
import edge_tts

PACK = sys.argv[1] if len(sys.argv) > 1 else 'ryan'
VOICE = sys.argv[2] if len(sys.argv) > 2 else 'en-GB-RyanNeural'
RATE = int(sys.argv[3]) if len(sys.argv) > 3 else 0
PITCH = int(sys.argv[4]) if len(sys.argv) > 4 else 0
RASP = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
ONLY = sys.argv[6].split(',') if len(sys.argv) > 6 else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voice', PACK)
os.makedirs(OUT, exist_ok=True)

ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
def en(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')
    h, r = divmod(n, 100)
    return ONES[h] + ' hundred' + (' and ' + en(r) if r else '')

ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh']
# (soubor, text, rychlost navíc %, výška navíc Hz)
jobs = []
for n in range(0, 181):
    if n == 180: jobs.append(('n180', 'One hundred... and eighty!', -22, 5))
    elif n == 0: jobs.append(('n0', 'No score.', 0, 0))
    else: jobs.append((f'n{n}', en(n) + ('!' if n >= 100 else '.'), -5 if n >= 100 else 0, 3 if n >= 140 else 0))
for n in range(2, 171):
    jobs.append((f'r{n}', f'You require {en(n)}.', 0, 0))
for i, o in enumerate(ORD):
    jobs.append((f'leg{i + 1}', f'Game shot, and the {o} leg!', -3, 2))
    jobs.append((f'set{i + 1}', f'Game shot, and the {o} set!', -3, 2))
jobs += [('match', 'Game shot, and the match!', -8, 4), ('noscore', 'No score.', 0, 0),
         ('gameon', 'Game on!', 0, 2), ('legstart', 'Game on!', 0, 2),
         ('bullup', 'Bull up, for the throw.', 0, 0), ('tothrow', 'to throw first.', 0, 0),
         ('tiebreak', 'Tie break. Must win by two clear legs.', 0, 0)]
if ONLY: jobs = [j for j in jobs if j[0] in ONLY]

FF = None
if RASP > 0:
    import imageio_ffmpeg
    FF = imageio_ffmpeg.get_ffmpeg_exe()

def rasp(src, dst):
    a = RASP
    flt = (f"[0:a]aformat=sample_fmts=fltp:channel_layouts=mono,aresample=24000,asplit=3[a][b][c];"
           f"anoisesrc=color=pink:amplitude=1:sample_rate=24000:duration=12[n];"
           f"[b][n]amultiply,highpass=f=900,lowpass=f=5000,volume={1.6 * a:.2f}[g];"
           f"[c]volume={2 + 4 * a:.1f},asoftclip=type=tanh,volume={0.25 * a:.2f}[d];"
           f"[a][g][d]amix=inputs=3:duration=first:normalize=0,"
           f"equalizer=f=120:t=q:w=1:g={2 + 3 * a:.1f},equalizer=f=2600:t=q:w=1.2:g=2,alimiter=limit=0.9")
    subprocess.run([FF, '-y', '-loglevel', 'error', '-i', src, '-filter_complex', flt, '-ac', '1', '-ar', '24000', '-b:a', '48k', dst], check=True)

async def one(sem, k, text, r, p):
    path = os.path.join(OUT, k + '.mp3')
    if os.path.exists(path) and os.path.getsize(path) > 0 and not ONLY: return
    async with sem:
        for attempt in range(3):
            try:
                rate, pitch = RATE + r, PITCH + p
                tmp = path + '.raw.mp3' if FF else path
                await edge_tts.Communicate(text, VOICE, rate=f'{rate:+d}%', pitch=f'{pitch:+d}Hz').save(tmp)
                if FF: await asyncio.to_thread(rasp, tmp, path); os.remove(tmp)
                return
            except Exception as e:
                err = e; await asyncio.sleep(1 + attempt)
        print('FAIL', k, err)

async def main():
    sem = asyncio.Semaphore(6)
    await asyncio.gather(*(one(sem, *j) for j in jobs))
asyncio.run(main())
print(len(jobs), 'clips ->', OUT)
