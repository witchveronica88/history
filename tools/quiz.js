/* 퀴즈 문제 검사. 문제를 넣거나 고친 뒤 올리기 전에 돌린다.
   node tools/quiz.js            모든 문제의 형식을 검사한다. 문제가 있으면 줄마다 알려 주고 1로 끝난다
   node tools/quiz.js show 고조선  그 단원의 질문 · 보기 · 답 · 풀이를 읽기 좋게 보여 준다(단원 이름을 빼면 모두)
   뜻이 통하는지, 틀린 보기가 맞는 말이 되지 않는지는 기계가 모른다. 꼭 show로 읽어 본다 */
const fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (from, to) => { const a = h.indexOf(from) + from.length; return h.slice(a, h.indexOf(to, a)); };
const D = JSON.parse(cut('window.HIST_DATA = ', '</script>').trim().replace(/;$/, ''));
const QUIZ = eval('[' + cut('var QUIZ = [', '\n    ];') + ']');
const NOTE = eval('({' + cut('var WORD_NOTE = {', '\n    };') + '})');
const word = o => typeof o === 'string' ? o : o[0];
const why = o => typeof o !== 'string' ? o[1] : NOTE[o] || (QUIZ.find(x => x.a === o && x.q) || { q: '' }).q.replace('____', o);

if (process.argv[2] === 'show') {
  const unit = process.argv.slice(3).join(' ');
  QUIZ.filter(q => !unit || q.ev === unit).forEach(q => {
    console.log(`\n${q.id} · ${q.ev} · 난이도 ${q.lv}${q.closed ? ' · 더 내지 않음' : ''}\n${q.ask}\n  ○ ${q.a} — ${q.ex}`);
    q.no.forEach(o => console.log(`  × ${word(o)} — ${why(o)}`));
  });
  process.exit(0);
}

const bad = [], say = (q, t) => bad.push(`${q.id} ${t}: ${q.ask}`), bare = s => s.replace(/[\s·‘’'"「」『』()]/g, '');
const units = new Map(D.events.map(e => [e.title, e.era])), ids = new Set(), asks = new Set();
QUIZ.forEach(q => {
  if (ids.has(q.id) || !/^[kw]\d{2,}$/.test(q.id)) say(q, '번호가 겹치거나 꼴이 다름'); ids.add(q.id);
  if (asks.has(q.ask)) say(q, '같은 질문이 또 있음'); asks.add(q.ask);
  if (!units.has(q.ev) || units.get(q.ev) !== q.era) say(q, '단원이나 시대 이름이 다름');
  if ((q.id[0] === 'k') !== q.era.startsWith('한국사')) say(q, '번호의 지역이 다름');
  if (!q.ask.endsWith('까요?') || /[.?!] /.test(q.ask)) say(q, "질문이 '~까요?'로 끝나는 한 문장이 아님");
  if (/____/.test(q.ask)) say(q, '질문에 빈칸이 있음');
  if (bare(q.ask).includes(bare(q.a))) say(q, '질문에 답이 들어 있음');
  if (![1, 2, 3].includes(q.lv)) say(q, '난이도(lv)가 1~3이 아님');
  if (!q.ex || !q.ex.endsWith('.')) say(q, '풀이(ex)가 없거나 마침표로 끝나지 않음');
  if (!q.why && (q.q || '').split('____').length !== 2) say(q, '이름 문제에 빈칸 문장(q)이 없음');
  const o = [q.a].concat(q.no.map(word));
  if (o.length !== 4 || new Set(o.map(bare)).size !== 4) say(q, '보기가 서로 다른 넷이 아님');
  o.forEach(x => { if (x.length > 28) say(q, '보기가 너무 김(' + x + ')'); });
  q.no.forEach(x => { if (!why(x) || !why(x).endsWith('.')) say(q, '틀린 보기 풀이가 없음(' + word(x) + ')'); });
});
const live = QUIZ.filter(q => !q.closed), last = c => QUIZ.filter(q => q.id[0] === c).reduce((m, q) => Math.max(m, +q.id.slice(1)), 0);
units.forEach((era, t) => { if (!live.some(q => q.ev === t)) bad.push('문제가 없는 단원: ' + t); });
Object.keys(NOTE).forEach(k => { if (!QUIZ.some(q => q.no.includes(k))) bad.push('쓰이지 않는 WORD_NOTE: ' + k); });
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log(`문제 없음 · 내는 문제 ${live.length}개('왜·어떻게' ${live.filter(q => q.why).length}개) · 마지막 번호 k${last('k')} · w${last('w')}`);
