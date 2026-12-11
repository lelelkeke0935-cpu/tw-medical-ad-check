import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check, RULES } from '../src/check.mjs';

const ids = (text) => [...new Set(check(text).findings.map((f) => f.ruleId))].sort();

test('每條規則都有法源、說明、建議，且用全域比對', () => {
  for (const r of RULES) {
    assert.ok(r.id && r.title && r.law && r.why && r.fix, r.id);
    assert.ok(['red', 'yellow'].includes(r.level), r.id);
    assert.ok(r.pattern.global, `${r.id} 少了 g 旗標`);
  }
  assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length, '規則 id 不可重複');
});

const HITS = [
  ['植牙限時 8 折', 'promotion'],
  ['療程九折優惠', 'promotion'],
  ['預付儲值方案', 'promotion'],
  ['就醫即贈好禮', 'gift'],
  ['再送冷光美白', 'gift'],
  ['買一送一', 'gift'],
  ['首次諮詢免費', 'gift'],
  ['分期 0 利率', 'payment'],
  ['治療完成後再付款', 'payment'],
  ['國內首創微創技術', 'superlative'],
  ['全台唯一', 'superlative'],
  ['排名第一的診所', 'superlative'],
  ['最安全的療程', 'superlative-soft'],
  ['保證不痛', 'guarantee'],
  ['完全無痛植牙', 'guarantee'],
  ['植牙不會痛', 'painless'],
  ['完全根治牙周病', 'guarantee'],
  ['術前術後對比', 'before-after'],
  ['Before & After', 'before-after'],
  ['網紅親身體驗推薦', 'testimonial'],
  ['患者表示很滿意', 'testimonial'],
  ['記者專訪院長', 'interview'],
  ['祖傳秘方', 'secret-recipe'],
  ['私密處整形', 'sexual-function'],
  ['戒毒門診', 'addiction'],
  ['引進國外最新技術', 'unapproved'],
  ['滿意度 98', 'unverifiable'],
  ['95% 的患者', 'unverifiable'],
];
for (const [text, id] of HITS) {
  test(`會抓到：「${text}」→ ${id}`, () => assert.ok(ids(text).includes(id), `實際命中：${ids(text).join(', ') || '無'}`));
}

const SAFE = [
  '第一次看診請帶健保卡',
  '下顎第一大臼齒缺牙',
  '人生中第一顆恆牙',
  '免費諮詢專線：0800-000-000',
  '請看第一頁說明，坐第一排',
  '治療的第一步是檢查',
  '骨折處理請先固定',
  '院內提供免費停車',
  '請看我們的 IG 限時動態',
  '恆牙又稱永久齒',
  '看診時間：週一至週五 9:00–18:00',
  '本院位於台中市西區，鄰近捷運站',
];
for (const text of SAFE) {
  test(`不會誤判：「${text}」`, () => assert.deepEqual(ids(text), []));
}

test('行號與欄位正確，前後文有帶出來', () => {
  const { findings } = check('第一行沒事\n第二行保證有效');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].line, 2);
  assert.equal(findings[0].column, 4);
  assert.equal(findings[0].match, '保證');
  assert.equal(findings[0].before, '第二行');
  assert.equal(findings[0].after, '有效');
});

test('紅黃燈統計與通過判斷', () => {
  const r = check('限時優惠，最安全');
  assert.equal(r.summary.red, 2);
  assert.equal(r.summary.yellow, 1);
  assert.equal(r.summary.pass, false);
  assert.equal(check('門診時間調整如下').summary.pass, true);
});

test('長文介紹療程卻沒寫風險 → 整篇黃燈；寫了副作用就不提醒', () => {
  const body = '植牙療程介紹。'.repeat(50);
  assert.equal(check(body).notes.length, 1);
  assert.equal(check(body + '可能的副作用包括腫脹。').notes.length, 0);
  assert.equal(check('植牙療程介紹。').notes.length, 0, '短文不提醒');
});

test('不是字串會丟錯', () => assert.throws(() => check(null), TypeError));

const CLI = fileURLToPath(new URL('../bin/tw-med-ad-check.mjs', import.meta.url));
test('命令列：有紅燈結束碼 1，沒有是 0，--json 可解析', () => {
  const bad = spawnSync(process.execPath, [CLI], { input: '限時特價' , encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /紅燈 2/);
  const ok = spawnSync(process.execPath, [CLI], { input: '門診時間', encoding: 'utf8' });
  assert.equal(ok.status, 0);
  const json = spawnSync(process.execPath, [CLI, '--json'], { input: '保證', encoding: 'utf8' });
  assert.equal(JSON.parse(json.stdout)[0].findings[0].ruleId, 'guarantee');
  const missing = spawnSync(process.execPath, [CLI, '/不存在的檔案.txt'], { encoding: 'utf8' });
  assert.equal(missing.status, 2);
});
