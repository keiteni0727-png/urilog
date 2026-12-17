"use strict";
/* ウリログ：うりぼーの森（おうち・もり・ひろば・ショップ の画面と下のメニュー）
   ファイルの分け方：core.js（共通の道具・状態）→ 各機能 → events.js（ボタン）→ boot.js（Firebase につないで起動）
   どのファイルの関数・変数も、ほかのファイルからそのまま使える（ふつうの <script> で順に読み込む）
   ・おうちのタブの id は "uri"（うりぼーの動き・ごはんの演出が #ustage / #uri / #ububble を使うため）
   ・きせかえ（pet.wear）はおうちともりで同じ。もようがえはおうち（pet.room）ともり（pet.mori）で別 */
const WORLD_TABS = ["uri", "mori", "hiroba", "shop"];
const isWorld = () => WORLD_TABS.includes(S.tab);

/* ---------- 下のメニュー（くさはら） ---------- */
function navHtml(){
  const od = S.tab === "memo" ? 0 : notesNew().length, fb = S.needRules ? 0 : futariBadge(), nb = noticeCount();
  const hb = ["game", "jump", "otsu", "omi", "uq"].some(id => dOn(id) && !dailyOf(id).done(me()));
  const tabs = [
    ["uri", "🏠", "おうち", nb || !uriState().fedMe, S.tab === "uri"],
    ["mori", "🌳", "もり", moriFindLeft(), S.tab === "mori"],
    ["hiroba", "🪧", "ひろば", hb, S.tab === "hiroba"],
    ["od", "📍", "おでかけ", od, isOd()],
    ["futari", "💞", "ふたり", fb, S.tab === "futari"],
    ["shop", "🎪", "ショップ", gFreeLeft(), S.tab === "shop"]
  ];
  return `<nav class="gnav"><div class="in">${tabs.map(([id, e, n, b, on]) => `<button class="${on ? "on" : ""}" data-a="tab" data-v="${id}"><span class="ic">${e}</span><b>${n}</b>${b ? `<i class="dot"></i>` : ""}</button>`).join("")}</div></nav>`;
}
/* 上の札（どんぐり・設定） */
const wTop = () => `<div class="wtop"><div class="wpill">${AC}<b>${S.pet?.acorns || 0}</b></div><button class="wmenu" data-a="settings" aria-label="設定">≡</button></div>`;
const rbtn = (ic, n, act, extra) => `<button class="rbtn" ${act}><span class="c">${ic}${extra || ""}</span><b>${n}</b></button>`;

/* ---------- おうち：ななめ上から見た部屋 ---------- */
const ISO = { T: [180, 120], R: [345, 205], B: [180, 290], L: [15, 205], up: 120 };
const isoSlope = (ISO.R[1] - ISO.T[1]) / (ISO.R[0] - ISO.T[0]);
/* かべにそって置く（左のかべは右上がり・右のかべは右下がり） */
const onLeftWall = (x, y, s, inner) => `<g transform="matrix(${s} ${-isoSlope * s} 0 ${s} ${x} ${y})">${inner}</g>`;
const onRightWall = (x, y, s, inner) => `<g transform="matrix(${s} ${isoSlope * s} 0 ${s} ${x} ${y})">${inner}</g>`;
function isoRoomSvg(room){
  room = room || roomNow();
  const K = "iso" + (isoRoomSvg.n = (isoRoomSvg.n || 0) + 1), { T, R, B, L, up } = ISO, p = a => a.join(" ");
  const it = s => room[s] ? rItemSvg(room[s], K + s) : "";
  const fl = `M${p(T)} L${p(R)} L${p(B)} L${p(L)}Z`;
  const lw = `M${p(L)} L${L[0]} ${L[1] - up} L${T[0]} ${T[1] - up} L${p(T)}Z`;
  const rw = `M${p(T)} L${T[0]} ${T[1] - up} L${R[0]} ${R[1] - up} L${p(R)}Z`;
  const stand = (x, y, s, inner) => inner ? `<ellipse cx="${x}" cy="${y + 2}" rx="${42 * s}" ry="${9 * s}" fill="#3a2230" opacity=".12"/><g transform="translate(${x} ${y}) scale(${s})" filter="url(#${K}p)">${inner}</g>` : "";
  return `<svg class="isosvg" viewBox="0 0 360 300" aria-hidden="true">
    <defs>${rWallDef(room.wall, K)}${rFloorDef(room.floor, K)}${uPuffy(K + "p")}</defs>
    <path d="${lw}" fill="url(#${K}wp)"/><path d="${rw}" fill="url(#${K}wp)"/><path d="${rw}" fill="#3a2230" opacity=".06"/>
    <path d="${fl}" fill="url(#${K}fp)"/><path d="${fl}" fill="#fff" opacity=".12"/>
    <path d="M${L[0]} ${L[1] - 8} L${T[0]} ${T[1] - 8} L${R[0]} ${R[1] - 8}" fill="none" stroke="#fff" stroke-width="7" opacity=".9"/>
    <g filter="url(#${K}p)">${room.win ? onLeftWall(98, 112, .78, it("win")) : ""}${room.deco ? onRightWall(264, 100, .78, it("deco")) : ""}</g>
    ${room.rug ? `<g transform="translate(184 222) scale(.78 .9)" filter="url(#${K}p)">${it("rug")}</g>` : ""}
    ${stand(92, 222, .78, it("fl"))}${stand(292, 208, .78, it("fr"))}
    <path d="${lw}" fill="none" stroke="#5d4650" stroke-width="3" stroke-linejoin="round"/><path d="${rw}" fill="none" stroke="#5d4650" stroke-width="3" stroke-linejoin="round"/>
    <path d="M${p(L)} L${p(B)} L${p(R)}" fill="none" stroke="#5d4650" stroke-width="5" stroke-linejoin="round"/>
  </svg>`;
}
/* うりぼーがいまほしいもの（吹き出し。押すとそのおせわ） */
function uriWant(){
  const u = uriState();
  if (u.mood === "sleep") return null;
  if (!u.fedMe) return { e: "🍠", a: "osewa" };
  if (lettersIn().length) return { e: "💌", a: "letterGet" };
  if (dOn("toy") && TOYS.some(t => toyOwned(t.id)) && !playedToday(me())) return { e: "🧸", a: "toysOpen" };
  if (dOn("snack") && !snkToday(me())) return { e: "🍰", a: "snackOpen" };
  return null;
}
function noticeCount(){ try { return (noticeHtml().match(/class="nrow"/g) || []).length; } catch (e) { return 0; } }
function viewOuchi(){
  if (S.needRules) return `<div class="card"><p class="muted">うりぼーを使うには、Firebaseのルール更新が必要です</p></div>`;
  uriSouvCheck(); uriCoopFx();
  const u = uriState(), want = uriWant(), nb = noticeCount(), pu = partnerUid();
  const pct = u.next ? Math.min(100, Math.round((u.xp - u.cur) / (u.next - u.cur) * 100)) : 100;
  const pk = dailyPicks(), dn = pk.filter(id => dailyOf(id).done(me())).length;
  const say = S.uriSay || (u.mood === "sleep" ? "すやすや…" : uriSpecial() ? uriSeason().line : u.mood === "sad" ? "さみしかったぷぎ…" : "");
  return `<div class="scene ouchi">${wTop()}
    <div class="wname"><button data-a="uriName">${esc(uriName())} ✎</button><span>${esc(ust()[u.st][1])}</span></div>
    ${nb ? `<div class="wlt">${rbtn("📣", "おしらせ", `data-a="notices"`, `<i class="cnt">${nb}</i>`)}</div>` : ""}
    <div class="room" id="ustage">${isoRoomSvg()}
      <div class="uri s${u.st} ${u.mood === "sleep" ? "sleep" : "idle"}" id="uri" data-a="uriTap">${uriSvg(u.st, u.mood, uw())}</div>
      <div class="ububble" id="ububble" ${say ? "" : "hidden"}>${esc(say)}</div>
      ${want ? `<button class="uwant" data-a="${want.a}">${want.e}</button>` : ""}
    </div>
    ${pu ? `<div class="wfed">${[me(), pu].map(id => `<span>🍠 ${esc(nameOf(id))} ${S.pet?.feeds?.[id]?.last === today() ? "✅" : "…"}</span>`).join("")}${coopNow().streak ? `<span>🤝 れんぞく${coopNow().streak}日</span>` : ""}</div>` : ""}
    <div class="wside l">
      <button class="rbtn" data-a="albumOpen"><span class="c">🏅<i class="cnt lv">${u.st + 1}</i></span><b>ランク</b><small class="bar"><i style="width:${pct}%"></i></small></button>
      ${rbtn("🤲", "ふれあう", `data-a="uriTap"`)}
    </div>
    <div class="wside r">
      <button class="rbtn" data-a="dailyOpen"><span class="c">📋${dn < DAILY_N ? `<i class="dot"></i>` : ""}</span><b>お楽しみ</b><small>${dn} / ${DAILY_N}</small></button>
      ${rbtn("📖", "きろく帳", `data-a="kiroku"`)}
    </div>
    <div class="wbig"><button class="big" data-a="osewa"><span>🍠</span>おせわ</button><button class="big" data-a="wardrobeHave"><span>🎀</span>きせかえ</button><button class="big wd" data-a="roomOpen"><span>🛏️</span>もようがえ</button></div>
  </div>`;
}
/* おせわ：ごはん（毎日）・おやつ・あそぶ（日替わり） */
function openOsewa(){
  const u = uriState();
  const row = (e, n, sub, ok, act, off) => `<button class="drow ${ok ? "ok" : ""} ${off ? "off" : ""}" ${act}><span class="de">${e}</span><div class="t"><b>${n}</b><small>${sub}</small></div>${ok ? `<span class="dck">✓</span>` : `<span class="go">›</span>`}</button>`;
  openSheetK("osewa", `<h3>🍠 おせわ<button class="x" data-a="close">×</button></h3>
    <div class="card daily" style="box-shadow:none;padding:0 4px">
    ${row("🍠", "ごはん", u.fedMe ? "きょうはあげたよ" : "まいにち ・ せいちょう+3", u.fedMe, u.fedMe ? "" : `data-a="feedGo"`)}
    ${row("🍰", "おやつ", dOn("snack") ? (snkToday(me()) ? "きょうはあげたよ" : "きょうのお楽しみ") : dailyOffSub("snack"), !!snkToday(me()), `data-a="snackOpen"`, !dOn("snack") && !snkToday(me()))}
    ${row("🧸", "あそぶ", dOn("toy") ? (playedToday(me()) ? "きょうはあそんだよ" : toyTileSub()) : dailyOffSub("toy"), playedToday(me()), `data-a="toysOpen"`, !dOn("toy"))}
    </div>`);
}
/* ごはん：シートを閉じて、部屋でごはんの演出 */
function feedGo(){ closeSheet(); S.tab = "uri"; render(); const b = document.createElement("button"); setTimeout(() => uriFeed(b), 60); }
function openDaily(){ openSheetK("daily", `<h3>📋 きょうのお楽しみ<button class="x" data-a="close">×</button></h3>${dailyHtml()}`); }
function openNotices(){ openSheetK("notice", `<h3>📣 おしらせ<button class="x" data-a="close">×</button></h3>${noticeHtml() || `<p class="muted">おしらせはないよ</p>`}`); }
/* きろく帳：アルバム・えはがき・ガチャ・おてがみ・今日の質問 */
function openKiroku(){
  const row = (e, n, sub, act) => `<button class="drow" ${act}><span class="de">${e}</span><div class="t"><b>${n}</b><small>${sub}</small></div><span class="go">›</span></button>`;
  const gp = gachaPool(), gh = gachaHave();
  openSheetK("kiroku", `<h3>📖 きろく帳<button class="x" data-a="close">×</button></h3><div class="card daily" style="box-shadow:none;padding:0 4px">
    ${row("🐗", "成長アルバム", `${uriState().st + 1} / ${ust().length} だんかい`, `data-a="albumOpen"`)}
    ${row("💌", "えはがき", `${cardsHave()} / ${OTSU_SPOTS.length} まい`, `data-a="cardsOpen"`)}
    ${row("💊", "ガチャずかん", `${gh} / ${gp.length}`, `data-a="gZukan"`)}
    ${row("✉️", "これまでのおてがみ", `${S.letters.length}通`, `data-a="letters"`)}
    ${row("💭", "これまでの質問", "ふたりの答え", `data-a="qaHist"`)}
  </div>`);
}
function openZukan(){
  const pool = gachaPool();
  openSheetK("zukan", `<h3>💊 ガチャずかん<button class="x" data-a="close">×</button></h3>
    ${GACHAS.map((g, i) => { const p = gachaPool(i + 1); return `<div class="lbl2">${g.n}（${gachaHave(i + 1)} / ${p.length}）</div><div class="wgrid">${p.map(x => `<div class="witem ${gHas(x) ? "" : "lock"}">${gThumb(x)}<b>${gHas(x) ? esc(x.it.n) : "？？？"}</b></div>`).join("")}</div>`; }).join("")}
    <p class="muted otp">${gachaHave()} / ${pool.length} あつめた</p>`);
}

/* ---------- ひろば：遊びの行き先 ---------- */
const SPOTS = [
  { id:"game", n:"どんぐり拾いの森", e:"🌰", c:"#8fc77f", bg:"#d9efc9", act:"gameOpen" },
  { id:"jump", n:"ジャンプのおか",   e:"⛰️", c:"#7fb9d6", bg:"#d6ecf6", act:"jumpOpen" },
  { id:"otsu", n:"おつかいの道",     e:"🎒", c:"#e3a35c", bg:"#fbe6cc", act:"otsuOpen" },
  { id:"omi",  n:"うらないの神社",   e:"🎋", c:"#ec8fa8", bg:"#fde3ea", act:"omikuji" },
  { id:"uq",   n:"ものしりの木",     e:"🧩", c:"#b69ae0", bg:"#ece4fb", act:"qz" }
];
function spotInfo(s){
  const done = dailyOf(s.id).done(me());
  if (s.id === "otsu") { const o = otsuOf(me()); if (otsuAway(o)) return { on: true, t: `🕒 あと${fmtLeft(o.back - Date.now())}` }; if (otsuBack(o)) return { on: true, t: "✨ かえってきたよ" }; }
  if (s.id === "game" && done) return { on: true, t: `${AC} きょう ${gameInfo(me()).last ?? 0}こ` };
  if (s.id === "jump" && done) return { on: true, t: `きょう ${jumpInfo(me()).last ?? 0}こ` };
  if (s.id === "omi" && done) return { on: true, t: `きょうは ${omikuji(today()).total}` };
  if (done) return { on: true, t: "✓ きょうはできた" };
  if (!dOn(s.id)) return { on: false, t: `次は ${dailyNext(s.id)}` };
  return { on: true, t: "きょうのお楽しみ", hot: true };
}
function viewHiroba(){
  return `<div class="scene hiroba">${wTop()}<div class="htl">うりぼーの森のひろば</div>
    ${SPOTS.map(s => { const i = spotInfo(s); return `<div class="spot ${i.on ? "" : "off"}">
      <div class="rib" style="background:${s.c}">${s.n}</div>
      <div class="pic" style="background:${s.bg}" data-a="${s.act}"><span>${s.e}</span></div>
      <div class="sgo"><span class="tag2">${i.t}</span><button class="gob ${i.hot ? "hot" : ""}" data-a="${s.act}">${i.on ? "行く！" : "おやすみ"}</button></div>
    </div>`; }).join("")}</div>`;
}

/* ---------- ショップ：ガチャの台とお店 ---------- */
const gFreeLeft = () => !S.needRules && S.pet && S.pet?.gfree?.[me()] !== today();
function viewShop(){
  const bal = S.pet?.acorns || 0, on = dOn("gacha");
  const mach = (i, free) => { const g = GACHAS[i], p = gachaPool(i + 1);
    return `<div class="mach ${!free && !on ? "off" : ""}"><div class="h">${free ? "1日1回 むりょうガチャ" : `${g.n}ガチャ`}<small>${free ? (gFreeLeft() ? "きょうはまだ引けるよ" : "またあした") : `${gachaHave(i + 1)} / ${p.length} あつめた`}</small></div>
      <div class="b"><div class="gm">${gachaMachine(i + 1).replace('id="gmach"', "")}</div><div class="r"><div class="lst">${free ? "ノーマルの中からひとつ" : esc(p.slice(0, 2).map(x => x.it.n).join("・")) + " など"}</div>
      ${free ? `<button class="pull free" data-a="gachaFree" ${gFreeLeft() ? "" : "disabled"}>ひく<em>むりょう</em></button>`
        : `<button class="pull" data-a="gachaTier" data-v="${i + 1}">${on ? "ひく" : "おやすみ"}<em>${on ? `${AC}${g.p}` : `次は ${dailyNext("gacha")}`}</em></button>`}</div></div></div>`; };
  const shop = (e, n, sub, act) => `<button class="srow" ${act}><span>${e}</span><b>${n}</b><small>${sub}</small></button>`;
  return `<div class="scene shop"><div class="awn"></div>${wTop()}<div class="sign">${AC} どんぐりガチャ</div>
    ${mach(0, true)}${mach(0)}${mach(1)}${mach(2)}
    <div class="sign sm">🏪 おみせ</div>
    <div class="shops">
      ${shop("🎀", "きせかえやさん", "ふく・アクセサリー", `data-a="wardrobeShop"`)}
      ${shop("🛋️", "かぐやさん", "おうちのもようがえ", `data-a="roomOpen"`)}
      ${shop("🍰", "おやつやさん", dOn("snack") ? "きょうのお楽しみ" : `おやすみ ・ 次は${dailyNext("snack")}`, `data-a="snackOpen"`)}
      ${shop("🧸", "おもちゃやさん", dOn("toy") ? "きょうのお楽しみ" : `おやすみ ・ 次は${dailyNext("toy")}`, `data-a="toysOpen"`)}
    </div></div>`;
}
