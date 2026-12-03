# Předgeneruje hlášky volače neuronovým hlasem (edge-tts) do voice/en/*.mp3
import asyncio, os, sys
import edge_tts

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voice', 'en')
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-GB-RyanNeural'
os.makedirs(OUT, exist_ok=True)

ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
def en(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')
    h, r = divmod(n, 100)
    return ONES[h] + ' hundred' + (' and ' + en(r) if r else '')

ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh']
jobs = []
for n in range(0, 181):
    if n == 180: jobs.append(('n180', 'One hundred... and eighty!', '-28%', '+6Hz'))
    elif n == 0: jobs.append(('n0', 'No score.', '-5%', '+0Hz'))
    else: jobs.append((f'n{n}', en(n) + ('!' if n >= 100 else '.'), '-8%' if n >= 100 else '-3%', '+3Hz' if n >= 140 else '+0Hz'))
for n in range(2, 171):
    jobs.append((f'r{n}', f'You require {en(n)}.', '-3%', '+0Hz'))
for i, o in enumerate(ORD):
    jobs.append((f'leg{i + 1}', f'Game shot, and the {o} leg!', '-6%', '+2Hz'))
    jobs.append((f'set{i + 1}', f'Game shot, and the {o} set!', '-6%', '+2Hz'))
jobs += [('match', 'Game shot, and the match!', '-10%', '+4Hz'), ('noscore', 'No score.', '-5%', '+0Hz'),
         ('gameon', 'Game on!', '-5%', '+2Hz'), ('legstart', 'Game on!', '-5%', '+2Hz'),
         ('bullup', 'Bull up, for the throw.', '-4%', '+0Hz'), ('tothrow', 'to throw first.', '-3%', '+0Hz'),
         ('tiebreak', 'Tie break. Must win by two clear legs.', '-4%', '+0Hz')]

async def one(sem, k, text, rate, pitch):
    path = f'{OUT}/{k}.mp3'
    if os.path.exists(path) and os.path.getsize(path) > 0: return
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch).save(path); return
            except Exception as e:
                await asyncio.sleep(1 + attempt)
        print('FAIL', k)

async def main():
    sem = asyncio.Semaphore(6)
    await asyncio.gather(*(one(sem, *j) for j in jobs))
asyncio.run(main())
print(len(jobs), 'clips')
