# Vyvolávač z ElevenLabs (model v3 s pokyny k emocím): vygeneruje sadu nahrávek (stejné názvy jako voice/thomas).
# Klíč se čte ze souboru %USERPROFILE%\.elevenlabs_key (nikdy ne z projektu), hlas = Voice ID.
# Použití: python tools/gen_voice_el.py <balíček> <voice_id> [jen,tyto,klíče | ukazky]
# 180 se neskládá tady: je to ručně poskládaná nahrávka (dlouhé „one hundred“, pauza, dlouhé „eighty“).
import json, os, sys, time, subprocess, urllib.request, urllib.error, concurrent.futures as cf
import imageio_ffmpeg

PACK, VOICE = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] else None
KEY = open(os.path.join(os.path.expanduser('~'), '.elevenlabs_key'), encoding='utf-8-sig').read().strip()
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voice', PACK)
FF = imageio_ffmpeg.get_ffmpeg_exe()
os.makedirs(OUT, exist_ok=True)

ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
def u100(n): return ONES[n] if n < 20 else TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')
def en(n):
    if n < 100: return u100(n)
    h, r = divmod(n, 100)
    return ONES[h] + ' hundred' + (' and ' + u100(r) if r else '')

# (klíč, text, stabilita v3: 0 = nejvíc emocí, 0.5 = přirozeně, hala)
def score(n):
    if n == 0: return ('No score.', 0.5, False)
    if n < 60: return (u100(n).capitalize() + '.', 0.5, False)
    if n < 100: return ('[energetic] ' + u100(n).capitalize() + '!', 0.5, False)
    h, r = divmod(n, 100)
    if not r: return ('[excited, drawn out] Onnne huuundred!', 0.0, True)
    if n < 140: return (f'[excited] One hundred... and {u100(r)}!', 0.0, True)
    return (f'[shouting, drawing it out] One hundred... and {u100(r).upper()}!!', 0.0, True)

ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh']
jobs = [(f'n{n}', *score(n)) for n in range(180)]
jobs += [(f'r{n}', f'You require... {en(n)}.', 0.5, False) for n in range(2, 171)]
for i, o in enumerate(ORD):
    jobs.append((f'leg{i + 1}', f'[excited] Game shot! And the {o} leg!', 0.0, True))
    jobs.append((f'set{i + 1}', f'[excited] Game shot! And the {o} set!', 0.0, True))
jobs += [('match', '[shouting at the top of his lungs] GAME SHOT... AND THE MATCH!!!', 0.0, True), ('noscore', 'No score.', 0.5, False),
         ('gameon', '[energetic] Game on!', 0.0, True), ('legstart', '[energetic] Game on!', 0.0, True),
         ('bullup', 'Bull up, for the throw.', 0.5, False), ('tothrow', 'to throw first.', 0.5, False),
         ('tiebreak', '[excited] Tie break! Must win by two clear legs.', 0.0, True)]
if ONLY == ['ukazky']: ONLY = ['n140', 'n100', 'n45', 'r36', 'leg1', 'match']
if ONLY: jobs = [j for j in jobs if j[0] in ONLY]

TRIM = 'silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse'
HALL = 'acompressor=threshold=-20dB:ratio=3.5:attack=5:release=150,aecho=0.8:0.5:55|110|180:0.25|0.15|0.08,'

def tts(text, stab):
    body = json.dumps({'text': text, 'model_id': 'eleven_v3', 'voice_settings': {'stability': stab, 'similarity_boost': 0.8}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128', data=body,
                                 headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    with urllib.request.urlopen(req, timeout=90) as r: return r.read()

stop = False
def one(job):
    global stop
    key, text, stab, hall = job
    dst = os.path.join(OUT, key + '.mp3')
    if stop: return f'SKIP {key}'
    if os.path.exists(dst) and os.path.getsize(dst) > 0 and not ONLY: return None
    err = ''
    for attempt in range(5):
        try:
            raw = dst + '.raw.mp3'
            open(raw, 'wb').write(tts(text, stab))
            subprocess.run([FF, '-y', '-loglevel', 'error', '-i', raw, '-af', f'aformat=channel_layouts=mono,{TRIM},{HALL if hall else ""}alimiter=limit=0.92',
                            '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
            os.remove(raw); return f'ok {key}'
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:200]
            if e.code in (401, 402, 403) or 'quota' in msg: stop = True; return f'STOP {key} {e.code} {msg}'
            err = f'{e.code} {msg}'; time.sleep(3 + attempt * 4)
        except Exception as e:
            err = str(e); time.sleep(3 + attempt * 4)
    return f'FAIL {key} {err}'

with cf.ThreadPoolExecutor(3) as ex:  # tarif dovolí 3 požadavky naráz
    for r in ex.map(one, jobs):
        if r and not r.startswith('ok'): print(r, flush=True)
print('hotovo ->', os.path.abspath(OUT), len([f for f in os.listdir(OUT) if f.endswith('.mp3') and not f.endswith('.raw.mp3')]), 'souborů')
