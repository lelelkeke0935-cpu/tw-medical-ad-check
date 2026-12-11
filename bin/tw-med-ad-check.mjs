#!/usr/bin/env node
// 用法：tw-med-ad-check [--json] <檔案…>     或     echo "文案" | tw-med-ad-check
// 結束碼：0 沒有紅燈、1 有紅燈、2 用法錯誤或讀不到檔案。
import { readFileSync } from 'node:fs';
import { check } from '../src/check.mjs';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const files = args.filter((a) => a !== '--json');

if (args.includes('-h') || args.includes('--help')) {
  console.log('用法：tw-med-ad-check [--json] <檔案…>\n      或把文字用管線送進來：echo "文案" | tw-med-ad-check');
  process.exit(0);
}

const inputs = [];
if (files.length) {
  for (const f of files) {
    try {
      let text = readFileSync(f, 'utf8');
      if (/\.html?$/i.test(f)) text = text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
      inputs.push({ name: f, text });
    } catch (e) {
      console.error(`讀不到檔案：${f}（${e.code ?? e.message}）`);
      process.exit(2);
    }
  }
} else if (!process.stdin.isTTY) {
  inputs.push({ name: '（標準輸入）', text: readFileSync(0, 'utf8') });
} else {
  console.error('請給檔案路徑，或用管線送入文字。加 --help 看用法。');
  process.exit(2);
}

let anyRed = false;
const results = inputs.map(({ name, text }) => ({ name, ...check(text) }));
for (const r of results) if (r.summary.red) anyRed = true;

if (asJson) {
  console.log(JSON.stringify(results, null, 2));
} else {
  for (const r of results) {
    console.log(`\n■ ${r.name}　紅燈 ${r.summary.red}、黃燈 ${r.summary.yellow}`);
    for (const f of r.findings) {
      const mark = f.level === 'red' ? '紅燈' : '黃燈';
      console.log(`  [${mark}] 第 ${f.line} 行第 ${f.column} 字「${f.match}」：${f.title}`);
      console.log(`         …${f.before}【${f.match}】${f.after}…`.replace(/\n/g, ' '));
      console.log(`         依據：${f.law}`);
      console.log(`         建議：${f.fix}`);
    }
    for (const n of r.notes) {
      console.log(`  [黃燈] 整篇：${n.title}\n         依據：${n.law}\n         建議：${n.fix}`);
    }
    if (r.summary.pass) console.log('  沒有命中規則。這不代表一定合法，圖片上的字與語意暗示仍要人工看。');
  }
  console.log('\n本工具只比對字詞，不是法律意見；最終請以主管機關與律師意見為準。');
}
process.exit(anyRed ? 1 : 0);
