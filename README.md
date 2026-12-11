# 醫療廣告合規檢查（tw-medical-ad-check）

貼上醫療廣告文案，依台灣醫療法與衛福部函令，標出可能違規的字句，並告訴你依據哪一條、可以怎麼改。

適合診所行銷、廣告代理商、設計師、接案文案在上架前自己先檢查一次。

> **這不是法律意見。** 本工具只比對字詞，抓不到圖片上的字與語意暗示。最終請以主管機關與律師意見為準。

## 怎麼用

### 網頁版

打開網頁、貼上文案、按「檢查」。文字只在你的瀏覽器裡檢查，不會上傳到任何地方。

本機試用：

```sh
npm run web        # 用 Python 開一個本機網頁伺服器
# 打開 http://127.0.0.1:8765/
```

### 命令列

需要 Node 22 以上，不用安裝任何套件。

```sh
node bin/tw-med-ad-check.mjs 文案.md 貼文.txt
echo "植牙限時 8 折" | node bin/tw-med-ad-check.mjs
node bin/tw-med-ad-check.mjs --json 文案.md     # 輸出 JSON
```

結束碼：沒有紅燈是 0，有紅燈是 1，讀不到檔案是 2。可以直接接在上架流程裡當關卡。

### 程式裡呼叫

```js
import { check } from './src/check.mjs';
const { findings, notes, summary } = check('保證不痛，限時優惠');
// summary → { red: 2, yellow: 0, pass: false }
```

## 會檢查哪些

| 燈號 | 項目 | 依據 |
|---|---|---|
| 紅燈 | 促銷、優惠、折扣、限時 | 醫療法第 86 條第 7 款；105 年令第 11 點 |
| 紅燈 | 贈品、免費、就醫即贈 | 醫療法第 61 條；105 年令第 11 點；94 年公告 |
| 紅燈 | 無息、分期、治療完成後再付款 | 醫療法第 61 條；94 年公告 |
| 紅燈 | 首創、唯一、第一、權威等排名用語 | 105 年令第 2 點 |
| 紅燈 | 保證、根治、永久、零風險等誇大用語 | 105 年令第 1、5 點；醫療法第 103 條 |
| 紅燈 | 治療前後對比 | 105 年令第 9 點 |
| 紅燈 | 祖傳秘方 | 醫療法第 86 條第 3 款 |
| 紅燈 | 生殖器整形、性功能 | 105 年令第 3 點 |
| 紅燈 | 成癮藥物治療 | 105 年令第 4 點 |
| 黃燈 | 「最好、最安全」等「最」字 | 105 年令第 2 點 |
| 黃燈 | 「無痛、不會痛」 | 105 年令第 5 點 |
| 黃燈 | 見證、代言、網紅推薦 | 醫療法第 86 條第 1 款；105 年令第 10 點 |
| 黃燈 | 專訪、記者、開箱 | 醫療法第 86 條第 5 款 |
| 黃燈 | 國外最新、人體試驗 | 105 年令第 12 點 |
| 黃燈 | 成功率、滿意度等數字 | 105 年令第 8 點 |
| 黃燈 | 長文介紹療程卻沒寫副作用與風險 | 105 年令第 6 點 |

紅燈：幾乎一定違規。黃燈：要看前後文判斷。

「105 年令」指衛生福利部 105 年 11 月 17 日衛部醫字第 1051667434 號令（醫療法第 86 條第 7 款「以其他不正當方式為宣傳」之範圍）。「94 年公告」指衛生福利部 94 年 3 月 17 日衛署醫字第 0940203047 號公告（醫療法第 61 條第 1 項「禁止之不正當方法」）。

規則全部放在 [`src/rules.mjs`](src/rules.mjs)，每一條都寫了法源、原因與改寫建議。

## 抓不到的

- 圖片、影片封面、字卡上的字
- 沒用到關鍵字、但整段在暗示療效的寫法
- 要合起來看才構成促銷的前後文
- 醫療法第 85 條「廣告內容以下列事項為限」的整體判斷

## 一起改

看到誤判或漏抓，歡迎開 issue 或送 PR。請附上原句與你認為正確的判斷，最好也附上依據的函釋或判決。修改規則時，請在 `tests/check.test.mjs` 補一個會抓到的例子和一個不該誤判的例子，再跑：

```sh
npm test
```

## English

A rule-based checker for Taiwan medical advertising copy (Traditional Chinese). Paste text and it flags phrases that likely violate Taiwan's Medical Care Act (Articles 61 and 86) and the Ministry of Health and Welfare's 2016 interpretation of "other improper means of promotion", with the legal basis and a suggested rewrite for each hit. Runs entirely in the browser or as a zero-dependency Node CLI. Not legal advice.

## 授權

[MIT](LICENSE)
