import {KokoroTTS} from 'kokoro-js';
import {phonemize} from 'phonemizer';
import {env} from '@huggingface/transformers';
import fs from 'fs';
env.cacheDir = './model/';
const html = fs.readFileSync(process.argv[2], 'utf8');
const pages = [...html.matchAll(/\{id:'(\w[\w-]*)',name:'([^']+)',bg:[^\n]*\n text:'([^']+)'/g)].map(m => ({id: m[1], name: m[2], text: m[3]})).filter(p => process.argv.length < 4 || process.argv.slice(3).includes(p.id));
console.log(pages.length, 'pages');
for (const w of ['Gabriel', 'Nazareth', 'Bethlehem', 'Herod', 'Jerusalem', 'frankincense', 'myrrh', 'Joseph', 'worshiped', 'Savior', 'Egypt']) console.log(w, (await phonemize(w, 'en-us')).join(' '));
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {dtype: 'fp32', device: 'cpu'});
fs.mkdirSync('wav', {recursive: true});
const times = fs.existsSync('times.json') ? JSON.parse(fs.readFileSync('times.json', 'utf8')) : {}, SR = 24000; let total = 0;
for (const pg of pages) {
  // whole sentences; a quote followed by "the angel said" stays with it
  const parts = [];
  for (const s of pg.text.match(/[^.!?]+[.!?]+”?/g).map(s => s.trim())) /^[a-z]/.test(s) && parts.length ? parts[parts.length - 1] += ' ' + s : parts.push(s);
  if (parts.join(' ') !== pg.text) throw Error('split lost words: ' + pg.id);
  parts.unshift(/[.!?]$/.test(pg.name) ? pg.name : pg.name + '.');
  const out = [], tw = []; let at = 0;
  for (const [i, p] of parts.entries()) {
    const a = await tts.generate(p.replace(/[“”]/g, '"').replace(/’/g, "'"), {voice: 'af_heart', speed: .9});
    if (a.sampling_rate !== SR) throw Error('rate');
    let s = 0, e = a.audio.length;
    while (s < e && Math.abs(a.audio[s]) < .004) s++;
    while (e > s && Math.abs(a.audio[e - 1]) < .004) e--;
    s = Math.max(0, s - 600); e = Math.min(a.audio.length, e + 1800);
    const d = (e - s) / SR;
    if (i) { // share the sentence out by word length, with a little extra after commas
      const ws = p.split(' '), wt = ws.map(w => w.replace(/[^\w]/g, '').length + 1.6 + (/[,!?.]”?$/.test(w) ? 2.5 : 0)), sum = wt.reduce((x, y) => x + y);
      let t = at + .02; ws.forEach((w, k) => { tw.push(Math.round(t * 10) / 10); t += wt[k] / sum * (d - .08) });
    }
    const gap = SR * (i ? .38 : .7) | 0;
    out.push(a.audio.slice(s, e), new Float32Array(gap)); at += d + gap / SR;
    const rate = p.length / d; if (rate < 8 || rate > 22) console.log('  odd speed', pg.id, rate.toFixed(1), p);
  }
  if (tw.length !== pg.text.split(' ').length) throw Error('word count ' + pg.id);
  const len = out.reduce((x, y) => x + y.length, 0), b = Buffer.alloc(44 + len * 2);
  let pk = 0; for (const o of out) for (const x of o) pk = Math.max(pk, Math.abs(x));
  b.write('RIFF', 0); b.writeUInt32LE(36 + len * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(len * 2, 40);
  let k = 44; for (const o of out) for (const x of o) { b.writeInt16LE(x / pk * .9 * 32767 | 0, k); k += 2 }
  fs.writeFileSync('wav/' + pg.id + '.wav', b); times[pg.id] = tw; total += len / SR;
  console.log(pg.id, (len / SR).toFixed(1) + 's', parts.length + ' sentences', 'peak ' + pk.toFixed(2));
}
fs.writeFileSync('times.json', JSON.stringify(times));
console.log('total', total.toFixed(0) + 's');
