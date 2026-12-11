import { RULES, ARTICLE_RISK } from './rules.mjs';

export { RULES, ARTICLE_RISK };

const CONTEXT_CHARS = 18;

// 檢查一段文字，回傳每個命中的位置與對應法條。瀏覽器與 Node 都能用。
export function check(text, { rules = RULES, articleRisk = ARTICLE_RISK } = {}) {
  if (typeof text !== 'string') throw new TypeError('text 必須是字串');
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);

  const findings = [];
  for (const rule of rules) {
    for (const m of text.matchAll(rule.pattern)) {
      const index = m.index;
      const line = upperBound(lineStarts, index);
      // 前後文只取同一行，不跨行。
      const lineStart = lineStarts[line - 1];
      const lineEnd = line < lineStarts.length ? lineStarts[line] - 1 : text.length;
      const end = index + m[0].length;
      findings.push({
        ruleId: rule.id,
        level: rule.level,
        title: rule.title,
        law: rule.law,
        why: rule.why,
        fix: rule.fix,
        match: m[0],
        index,
        line,
        column: index - lineStart + 1,
        before: text.slice(Math.max(lineStart, index - CONTEXT_CHARS), index),
        after: text.slice(end, Math.min(lineEnd, end + CONTEXT_CHARS)),
      });
    }
  }
  findings.sort((a, b) => a.index - b.index || (a.level === b.level ? 0 : a.level === 'red' ? -1 : 1));

  const notes = [];
  if (articleRisk && text.length >= articleRisk.minLength
      && articleRisk.treatment.test(text) && !articleRisk.disclosure.test(text)) {
    const { minLength, treatment, disclosure, ...note } = articleRisk;
    notes.push(note);
  }

  const red = findings.filter((f) => f.level === 'red').length;
  const yellow = findings.length - red + notes.length;
  return { findings, notes, summary: { red, yellow, pass: red === 0 && yellow === 0 } };
}

// 第一個大於 x 的位置（行號從 1 起算）。
function upperBound(arr, x) {
  let lo = 0, hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] <= x) lo = mid + 1; else hi = mid;
  }
  return lo;
}
