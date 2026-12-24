import os, wave, struct, math
here = os.path.dirname(os.path.abspath(__file__)) + '/'
def loud(d):
    v = [x for x in d if abs(x) > .009]
    return 20 * math.log10(math.sqrt(sum(x * x for x in v) / len(v)))
os.makedirs(here + 'even', exist_ok=True)
def soft(x):  # leave normal levels alone, round off only the loudest peaks
    a = abs(x)
    return x if a < .75 else math.copysign(.75 + .22 * math.tanh((a - .75) / .22), x)
for f in sorted(os.listdir(here + 'wav')):
    w = wave.open(here + 'wav/' + f); n = w.getnframes()
    d = [x / 32768 for x in struct.unpack('<%dh' % n, w.readframes(n))]
    for _ in range(3):
        g = 10 ** ((-19.5 - loud(d)) / 20); d = [x * g for x in d]
    hot = sum(abs(x) > .75 for x in d); d = [soft(x) for x in d]
    o = wave.open(here + 'even/' + f, 'wb'); o.setparams((1, 2, 24000, n, 'NONE', '')); o.writeframes(struct.pack('<%dh' % n, *[int(x * 32767) for x in d])); o.close()
    print(f, '%.1f dB' % loud(d), 'peak %.2f' % max(map(abs, d)), 'rounded', hot)
