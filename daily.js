"use strict";
/* ウリログ：きょうのお楽しみ（日替わり）
   ファイルの分け方：core.js（共通の道具・状態）→ 各機能 → events.js（ボタン）→ boot.js（Firebase につないで起動）
   どのファイルの関数・変数も、ほかのファイルからそのまま使える（ふつうの <script> で順に読み込む）
   ・ごはんは毎日。ほかの遊びはジャンルに分けて、日付とルームで決まる3つのジャンルから1つずつ（ふたりとも同じ・同じジャンルは1日1つまで）
   ・出ない日の遊びは「おやすみ」（開けない）。相手からとどいたもの（おてがみ・チケット）と、おつかい中・かえってきたおつかいは受け取れる
   ・おでかけ・きせかえ・おへや・アルバム・えはがき・記念日はいつでも開ける
   ・3つぜんぶやると、ひとりずつ どんぐり +DAILY_AC・せいちょう +DAILY_XP（pet.dly） */
const DUO = ["letter", "ticket", "aisho"];
const DAILY_N = 3, DAILY_AC = 10, DAILY_XP = 5;
const DGENRE = { kimochi: "きもち", quiz: "クイズ", uranai: "うんだめし", game: "ゲーム", osewa: "おせわ" };
/* 開いた・まわしたなど、ほかに記録がないものの「きょうやった」（pet.dmk[uid][id] = 日付） */
const dMarked = (u, id) => S.pet?.dmk?.[u]?.[id] === today();
function dailyMark(id){
  if (dMarked(me(), id)) return;
  S.pet = { ...(S.pet || {}), dmk: { ...(S.pet?.dmk || {}), [me()]: { ...(S.pet?.dmk?.[me()] || {}), [id]: today() } } };
  setDoc(petRef(), { dmk: { [me()]: { [id]: today() } } }, { merge: true }).catch(() => {});
}
const sentToday = (list, u) => (list || []).some(x => x.from === u && x.at && localDay(x.at) === today());
const DAILY = [
  { id:"qa",     g:"kimochi", e:"💭", n:"今日の質問",     done: u => !!qaAns(today(), u) },
  { id:"letter", g:"kimochi", e:"💌", n:"おてがみを書く", done: u => sentToday(S.letters, u) },
  { id:"ticket", g:"kimochi", e:"🎟", n:"チケットを贈る", done: u => sentToday(S.tickets, u) },
  { id:"uq",     g:"quiz",    e:"🧩", n:"うりぼークイズ", done: u => !!uqMine(u) },
  { id:"aisho",  g:"quiz",    e:"💯", n:"相性テスト",     done: u => dMarked(u, "aisho") },
  { id:"omi",    g:"uranai",  e:"🎋", n:"おみくじ",       done: u => omiOpened(u) },
  { id:"gacha",  g:"uranai",  e:"💊", n:"どんぐりガチャ", done: u => dMarked(u, "gacha") },
  { id:"game",   g:"game",    e:"🌰", n:"どんぐり拾い",   done: u => gameInfo(u).plays > 0 },
  { id:"jump",   g:"game",    e:"🦘", n:"うりぼージャンプ", done: u => jumpInfo(u).plays > 0 },
  { id:"toy",    g:"osewa",   e:"🧸", n:"あそぶ",         done: u => playedToday(u) },
  { id:"snack",  g:"osewa",   e:"🍰", n:"おやつ",         done: u => !!snkToday(u) },
  { id:"otsu",   g:"osewa",   e:"🎒", n:"おつかい",       done: u => otsuOf(u)?.day === today() }
];
const dailyOf = id => DAILY.find(x => x.id === id);
const dailyMemo = {};
/* その日の3つ：ジャンルを3つえらんで、それぞれから1つ（並びは DAILY の順） */
function dailyPicks(day){
  day = day || today();
  // 恋人がまだいないときは、ふたりでするもの（おてがみ・チケット・相性テスト）は出さない
  const solo = !partnerUid(), k = (S.roomId || "") + ":" + day, mk = k + (solo ? ":solo" : "");
  if (dailyMemo[mk]) return dailyMemo[mk];
  const R = omiRand(k + ":daily2"), gs = Object.keys(DGENRE);
  for (let i = gs.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [gs[i], gs[j]] = [gs[j], gs[i]]; }
  const pick = gs.slice(0, DAILY_N).map(g => { const a = DAILY.filter(x => x.g === g && !(solo && DUO.includes(x.id))); return a[Math.floor(R() * a.length)].id; });
  return (dailyMemo[mk] = DAILY.map(x => x.id).filter(id => pick.includes(id)));
}
const dOn = id => dailyPicks().includes(id);
/* 次にその遊びが出る日（「12/19（土）」） */
function dailyNext(id){
  const t = today();
  for (let i = 1; i <= 30; i++) { const d = addDays(t, i); if (dailyPicks(d).includes(id)) return i === 1 ? "あした" : `${+d.slice(5, 7)}/${+d.slice(8, 10)}(${WD[wdOf(d)]})`; }
  return "またこんど";
}
function dailyOff(id){ toast(`${dailyOf(id).n}はきょうはおやすみ。${dailyNext(id)}にまたね`); }
/* 遊びを開く前に呼ぶ：おやすみの日は false */
function dailyGate(id){ if (dOn(id)) return true; dailyOff(id); return false; }
const dailyDone = (uid, day) => S.pet?.dly?.[uid]?.last === (day || today());
/* タイルの小さい字：おやすみの日 */
const dailyOffSub = id => `おやすみ ・ 次は${dailyNext(id)}`;

/* ホームの「きょうのお楽しみ」 */
function dailyHtml(inSheet){
  if (S.needRules) return "";
  const u = uriState(), pk = dailyPicks(), n = pk.filter(id => dailyOf(id).done(me())).length, all = dailyDone(me());
  const row = (e, nm, sub, ok, act) => `<div class="drow ${ok ? "ok" : ""}" ${act}><span class="de">${e}</span><div class="t"><b>${nm}</b><small>${sub}</small></div>${ok ? `<span class="dck">✓</span>` : `<span class="go">›</span>`}</div>`;
  return `<div class="card daily">
    ${inSheet ? "" : `<h2>🌱 きょうのお楽しみ<span class="dn">${n} / ${DAILY_N}</span></h2>`}
    ${row("🍠", "ごはん", "まいにち", u.fedMe, u.fedMe ? "" : `data-a="feedGo"`)}
    ${pk.map(id => { const x = dailyOf(id), ok = x.done(me()); return row(x.e, x.n, `${DGENRE[x.g]} ・ ${dailySub(id)}`, ok, `data-a="dailyGo" data-v="${id}"`); }).join("")}
    <div class="dfoot ${all ? "on" : ""}">${all ? `🎉 きょうはぜんぶできた！ ${AC}+${DAILY_AC}・せいちょう+${DAILY_XP}` : `3つぜんぶで ${AC}+${DAILY_AC}・せいちょう+${DAILY_XP}`}</div>
  </div>`;
}
function dailySub(id){
  const pu = partnerUid(), x = dailyOf(id), his = pu && x.done(pu) ? `${esc(pName())}はやったよ` : "";
  if (id === "otsu") { const o = otsuOf(me()); if (otsuAway(o)) return `おつかい中 ・ あと${fmtLeft(o.back - Date.now())}`; if (otsuBack(o)) return "かえってきたよ！"; }
  if (id === "toy" && !TOYS.some(t => toyOwned(t.id))) return "おもちゃをかってあそぼう";
  if (id === "snack" && !snkToday(me())) return `${AC}${SNACKS[0].p}から`;
  return his || (x.done(me()) ? "できた" : "まだ");
}
function dailyGo(id){
  if (id === "qa") { openQa(); return; }
  ({ omi: openOmikuji, uq: () => openQz(), toy: openToys, game: openGame, jump: openJump, otsu: openOtsu, snack: openSnack,
     letter: openLetterNew, ticket: openTicketNew, aisho: () => { dailyMark("aisho"); openQuiz(); }, gacha: openGacha })[id]?.();
}
/* 3つぜんぶやったら、ごほうび（ひとりずつ・1日1回） */
let dailyBusy = false;
async function dailyCheck(){
  if (dailyBusy || S.needRules || !S.pet || dailyDone(me())) return;
  if (!dailyPicks().every(id => dailyOf(id).done(me()))) return;
  dailyBusy = true;
  const t = today(), now = Date.now(), cur = S.pet?.dly?.[me()] || {};
  try {
    await setDoc(petRef(), { dly: { [me()]: { last: t, at: now, n: increment(1) } }, acorns: increment(DAILY_AC) }, { merge: true });
    S.pet = { ...(S.pet || {}), dly: { ...(S.pet?.dly || {}), [me()]: { last: t, at: now, n: (cur.n || 0) + 1 } }, acorns: (S.pet?.acorns || 0) + DAILY_AC };
    toast(`🎉 きょうのお楽しみ、ぜんぶできた！どんぐり+${DAILY_AC}`);
    render();
  } catch (e) {} finally { dailyBusy = false; }
}
