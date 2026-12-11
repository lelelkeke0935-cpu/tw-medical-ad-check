import { check } from '../src/check.mjs';

const form = document.getElementById('form');
const textarea = document.getElementById('text');
const summary = document.getElementById('summary');
const list = document.getElementById('findings');

const SAMPLE = '開幕慶！植牙限時 8 折，再送冷光美白，保證不痛。\n國內首創微創技術，網紅親身體驗推薦，術前術後對比看這裡。';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function card({ level, title, law, fix, why }, quotes) {
  const li = el('li', `finding ${level}`);
  const head = el('p', 'finding-head');
  head.append(el('span', 'badge', level === 'red' ? '紅燈' : '黃燈'), el('strong', '', title));
  if (quotes.length > 1) head.append(el('span', 'count', `${quotes.length} 處`));
  li.append(head, ...quotes);
  li.append(el('p', 'why', why));
  const dl = el('dl');
  dl.append(el('dt', '', '依據'), el('dd', '', law), el('dt', '', '建議'), el('dd', '', fix));
  li.append(dl);
  return li;
}

function render() {
  const text = textarea.value;
  list.replaceChildren();
  if (!text.trim()) { summary.textContent = '還沒有檢查。'; return; }

  const { findings, notes, summary: s } = check(text);
  summary.textContent = s.pass
    ? '沒有命中規則。這不代表一定合法，圖片上的字與語意暗示仍要人工看。'
    : `紅燈 ${s.red} 處、黃燈 ${s.yellow} 處。`;

  // 同一條規則合成一張卡片；紅燈排前面，同燈號照第一次出現的位置排。
  const groups = new Map();
  for (const f of findings) {
    if (!groups.has(f.ruleId)) groups.set(f.ruleId, { rule: f, items: [] });
    groups.get(f.ruleId).items.push(f);
  }
  const ordered = [...groups.values()].sort((a, b) =>
    (a.rule.level === b.rule.level ? 0 : a.rule.level === 'red' ? -1 : 1) || a.items[0].index - b.items[0].index);

  for (const { rule, items } of ordered) {
    const quotes = items.map((f) => {
      const quote = el('p', 'quote');
      quote.append(el('span', 'where', `第 ${f.line} 行`), '…' + f.before, el('mark', '', f.match), f.after + '…');
      return quote;
    });
    list.append(card(rule, quotes));
  }
  for (const n of notes) list.append(card(n, [el('p', 'quote', '整篇文章')]));
}

form.addEventListener('submit', (e) => { e.preventDefault(); render(); });
document.getElementById('sample').addEventListener('click', () => {
  textarea.value = SAMPLE;
  render();
  textarea.focus();
});
