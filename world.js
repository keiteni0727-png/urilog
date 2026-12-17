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
  const tabs = [
    ["uri", "🏠", "おうち", nb || !uriState().fedMe, S.tab === "uri"],
    ["mori", "🌳", "もり", 0, S.tab === "mori"],
    ["hiroba", "🪧", "ひろば", fb, S.tab === "hiroba"],
    ["od", "📍", "おでかけ", od, isOd()],
    ["shop", "🎪", "ショップ", 0, S.tab === "shop"]
  ];
  return `<nav class="gnav"><div class="in">${tabs.map(([id, e, n, b, on]) => `<button class="${on ? "on" : ""}" data-a="tab" data-v="${id}"><span class="ic">${e}</span><b>${n}</b>${b ? `<i class="dot"></i>` : ""}</button>`).join("")}</div></nav>`;
}
/* 上の札（どんぐり・設定） */
const wTop = () => `<div class="wtop"><div class="wpill">${AC}<b>${S.pet?.acorns || 0}</b></div><button class="wmenu" data-a="settings" aria-label="設定">⚙︎</button></div>`;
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
  const pl = placeNow(), ed = S.tab === "uri" && S.rEdit, sel = ed && S.rSel;
  const furn = Object.entries(pl).sort(([a, x], [b, y]) => (ritemOf(a).s === "rug" ? -99 : x.i + x.j) - (ritemOf(b).s === "rug" ? -99 : y.i + y.j)).map(([id, c]) => {
    const [x, y] = cellXY(c.i, c.j), rug = ritemOf(id).s === "rug", f = c.f ? -1 : 1;
    return `<g class="furn ${sel === id ? "sel" : ""}" data-pid="${id}" transform="translate(${x} ${y})">${rug ? "" : `<ellipse cy="2" rx="33" ry="7" fill="#3a2230" opacity=".12"/>`}<g transform="scale(${(rug ? .62 : .78) * f} ${rug ? .72 : .78})" filter="url(#${K}p)">${rItemSvg(id, K + id)}</g></g>`;
  }).join("");
  const grid = ed ? `<g class="grid">${Array.from({ length: GRID_N * GRID_N }, (_, k) => { const i = k % GRID_N, j = Math.floor(k / GRID_N); return `<path data-cell="${i},${j}" d="${cellPath(i, j)}" fill="${sel && pl[sel] && pl[sel].i === i && pl[sel].j === j ? "rgba(244,163,184,.5)" : (i + j) % 2 ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.08)"}" stroke="rgba(255,255,255,.75)" stroke-width="1.2"/>`; }).join("")}</g>` : "";
  return `<svg class="isosvg" viewBox="0 0 360 300" aria-hidden="true">
    <defs>${rWallDef(room.wall, K)}${rFloorDef(room.floor, K)}${uPuffy(K + "p")}</defs>
    <path d="${lw}" fill="url(#${K}wp)"/><path d="${rw}" fill="url(#${K}wp)"/><path d="${rw}" fill="#3a2230" opacity=".06"/>
    <path d="${fl}" fill="url(#${K}fp)"/><path d="${fl}" fill="#fff" opacity=".12"/>
    <path d="M${L[0]} ${L[1] - 8} L${T[0]} ${T[1] - 8} L${R[0]} ${R[1] - 8}" fill="none" stroke="#fff" stroke-width="7" opacity=".9"/>
    <g filter="url(#${K}p)">${room.win ? onLeftWall(98, 112, .78, it("win")) : ""}${room.deco ? onRightWall(264, 100, .78, it("deco")) : ""}</g>
    ${grid}${furn}
    <path d="${lw}" fill="none" stroke="#5d4650" stroke-width="3" stroke-linejoin="round"/><path d="${rw}" fill="none" stroke="#5d4650" stroke-width="3" stroke-linejoin="round"/>
    <path d="M${p(L)} L${p(B)} L${p(R)}" fill="none" stroke="#5d4650" stroke-width="5" stroke-linejoin="round"/>
  </svg>`;
}
/* ---------- ゆかの家具は 6×6 のマスの好きなところに（pet.place：id → {i, j, f}。f は左右の向き） ---------- */
const GRID_N = 6, FREE_S = ["fl", "fr", "rug"];
const isFreeItem = it => !!it && FREE_S.includes(it.s);
const gU = [(ISO.R[0] - ISO.T[0]) / GRID_N, (ISO.R[1] - ISO.T[1]) / GRID_N], gV = [(ISO.L[0] - ISO.T[0]) / GRID_N, (ISO.L[1] - ISO.T[1]) / GRID_N];
const gPt = (a, b) => [ISO.T[0] + a * gU[0] + b * gV[0], ISO.T[1] + a * gU[1] + b * gV[1]];
const cellXY = (i, j) => gPt(i + .5, j + .5);
const cellPath = (i, j) => [gPt(i, j), gPt(i + 1, j), gPt(i + 1, j + 1), gPt(i, j + 1)].map((p, k) => (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("") + "Z";
/* 画面の点（svg の座標）からマスへ */
function xyCell(x, y){
  const dx = x - ISO.T[0], dy = y - ISO.T[1], det = gU[0] * gV[1] - gU[1] * gV[0];
  const a = (dx * gV[1] - dy * gV[0]) / det, b = (gU[0] * dy - gU[1] * dx) / det;
  return { i: Math.max(0, Math.min(GRID_N - 1, Math.floor(a))), j: Math.max(0, Math.min(GRID_N - 1, Math.floor(b))) };
}
/* 前の版の置き方（ゆか左・ゆか右・ラグ）から始める */
const PLACE_OLD = { fl: { i: 1, j: 4 }, fr: { i: 4, j: 0 }, rug: { i: 3, j: 3 } };
function placeNow(){
  const r = {};
  if (S.pet?.place) Object.entries(S.pet.place).forEach(([id, c]) => { const it = ritemOf(id); if (c && isFreeItem(it) && rOwned(it)) r[id] = { i: c.i | 0, j: c.j | 0, f: c.f ? 1 : 0 }; });
  else { const room = roomNow(); FREE_S.forEach(s => { if (room[s]) r[room[s]] = { ...PLACE_OLD[s], f: 0 }; }); }
  return r;
}
/* あいているマス（まんなかに近い順） */
function freeCell(pl, skipRug){
  const used = new Set(Object.entries(pl).filter(([id]) => !skipRug || ritemOf(id).s !== "rug").map(([, c]) => c.i + "," + c.j)), m = (GRID_N - 1) / 2, cells = [];
  for (let i = 0; i < GRID_N; i++) for (let j = 0; j < GRID_N; j++) cells.push({ i, j, d: Math.abs(i - m) + Math.abs(j - m) });
  const c = cells.sort((a, b) => a.d - b.d).find(c => !used.has(c.i + "," + c.j)) || { i: 2, j: 2 };
  return { i: c.i, j: c.j };
}
/* うりぼーが立つところ（家具のないマス。ラグの上はOK）：.room の中の % */
function uriSpot(){
  const c = freeCell(placeNow(), true), [x, y] = cellXY(c.i, c.j);
  return `left:${(x / 360 * 100 - 15).toFixed(1)}%;top:${(y / 300 * 100 - 33).toFixed(1)}%`;
}
/* 保存：はじめて動かしたときは、いまの置き方をまるごと書く（ch：id → マス か null） */
async function placeSaveMany(ch){
  const first = !S.pet?.place, pl = placeNow(), w = {};
  Object.entries(ch).forEach(([id, c]) => { if (c) pl[id] = c; else delete pl[id]; w[id] = c || deleteField(); });
  S.pet = { ...(S.pet || {}), place: pl };
  render();
  try { await setDoc(petRef(), { place: first ? pl : w }, { merge: true }); }
  catch (e) { toast("保存できませんでした（" + (e.code || e.message) + "）"); }
}
const placeSave = (id, c) => placeSaveMany({ [id]: c });
/* マスへ動かす。ほかの家具があれば入れかえる（ラグはラグどうし、家具は家具どうし） */
function placeMove(id, i, j){
  const pl = placeNow(), c = pl[id]; if (!c || (c.i === i && c.j === j)) return render();
  const rug = ritemOf(id).s === "rug";
  const other = Object.keys(pl).find(k => k !== id && pl[k].i === i && pl[k].j === j && (ritemOf(k).s === "rug") === rug);
  placeSaveMany({ [id]: { ...c, i, j }, ...(other ? { [other]: { ...pl[other], i: c.i, j: c.j } } : {}) });
}
const placeToggle = id => { const pl = placeNow(); return placeSave(id, pl[id] ? null : { ...freeCell(pl), f: 0 }); };
function roomEdit(on){ S.rEdit = on; S.rSel = null; closeSheet(); S.tab = "uri"; render(); }
function placeFlip(){ const pl = placeNow(), c = pl[S.rSel]; if (c) placeSave(S.rSel, { ...c, f: c.f ? 0 : 1 }); }
function placeSel(id){ S.rSel = id && S.rSel !== id ? id : null; render(); }
function placePut(){ const id = S.rSel; S.rSel = null; if (id) placeSave(id, null); }
/* もようがえ中：家具をつかんで動かす・選んでマスを押す */
function roomEditBind(){
  const svg = document.querySelector(".room.edit .isosvg"); if (!svg) return;
  let drag = null;
  const pt = e => { const m = svg.getScreenCTM().inverse(); return { x: m.a * e.clientX + m.c * e.clientY + m.e, y: m.b * e.clientX + m.d * e.clientY + m.f }; };
  svg.addEventListener("pointerdown", e => {
    const g = e.target.closest("[data-pid]");
    if (g) { const p = pt(e), o = placeNow()[g.dataset.pid]; S.rSel = g.dataset.pid; drag = { id: g.dataset.pid, g, s: xyCell(p.x, p.y), o, moved: false }; svg.setPointerCapture(e.pointerId); svg.querySelectorAll(".furn.sel").forEach(x => x.classList.remove("sel")); g.classList.add("sel"); g.parentNode.appendChild(g); e.preventDefault(); return; }
    const cell = e.target.closest("[data-cell]");
    if (cell && S.rSel) { const [i, j] = cell.dataset.cell.split(",").map(Number); placeMove(S.rSel, i, j); }
    else if (S.rSel) { S.rSel = null; render(); }
  });
  svg.addEventListener("pointermove", e => {
    if (!drag || !drag.o) return;
    const p = pt(e), q = xyCell(p.x, p.y), cl = v => Math.max(0, Math.min(GRID_N - 1, v));
    const c = { i: cl(drag.o.i + q.i - drag.s.i), j: cl(drag.o.j + q.j - drag.s.j) }, [x, y] = cellXY(c.i, c.j);
    if (drag.c && drag.c.i === c.i && drag.c.j === c.j) return;
    drag.c = c; drag.moved = true; drag.g.setAttribute("transform", `translate(${x} ${y})`);
  });
  const end = () => {
    if (!drag) return; const d = drag; drag = null;
    if (d.moved && d.c) placeMove(d.id, d.c.i, d.c.j); else render();
  };
  svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
}

/* うりぼーがいまほしいもの（吹き出し。押すとそのおせわ） */
function uriWant(){
  const u = uriState();
  if (u.mood === "sleep") return null;
  if (lettersIn().length) return { e: "💌", a: "letterGet" };
  if (!u.fedMe) return { e: "🍠", a: "feedGo" };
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
  if (S.rEdit) return viewRoomEdit(u);
  return `<div class="scene ouchi">${wTop()}
    <div class="wname"><button data-a="uriName">${esc(uriName())} ✎</button><span>${esc(ust()[u.st][1])}</span></div>
    ${nb ? `<div class="wlt">${rbtn("📣", "おしらせ", `data-a="notices"`, `<i class="cnt">${nb}</i>`)}</div>` : ""}
    <div class="room" id="ustage">${isoRoomSvg()}
      <div class="uri s${u.st} ${u.mood === "sleep" ? "sleep" : "idle"}" id="uri" data-a="uriTap" style="${uriSpot()}">${uriSvg(u.st, u.mood, uw())}</div>
      <div class="ububble" id="ububble" ${say ? "" : "hidden"}>${esc(say)}</div>
      ${want ? `<button class="uwant" data-a="${want.a}">${want.e}</button>` : ""}
    </div>
    ${pu ? `<div class="wfed">${[me(), pu].map(id => { const ok = S.pet?.feeds?.[id]?.last === today(); const nm = nameOf(id); return `<span class="${ok ? "ok" : ""}">🍠 ${esc(nm.length > 6 ? nm.slice(0, 6) + "…" : nm)} ${ok ? "あげた" : "まだ"}</span>`; }).join("")}${coopNow().streak ? `<span>🤝 れんぞく${coopNow().streak}日</span>` : ""}</div>` : ""}
    <div class="wrow">
      <button class="rbtn" data-a="albumOpen"><span class="c">🏅</span><b>ランク ${u.st + 1}</b><small class="bar"><i style="width:${pct}%"></i></small></button>
      <button class="rbtn" data-a="dailyOpen"><span class="c">📋</span><b>お楽しみ</b><small class="${dn >= DAILY_N ? "ok" : ""}">${dn >= DAILY_N ? "✓ できた" : `${dn} / ${DAILY_N}`}</small></button>
      ${rbtn("📖", "きろく帳", `data-a="kiroku"`)}
    </div>
    <div class="wbig"><button class="big" data-a="osewa"><span>🍠</span>おせわ</button><button class="big" data-a="wardrobeHave"><span>🎀</span>きせかえ</button><button class="big wd" data-a="roomEdit"><span>🛏️</span>もようがえ</button></div>
  </div>`;
}
/* もようがえ中のおうち：下のトレイで ゆかの家具・かべがみ・ゆか・まど・かべかざり を選ぶ */
const ETABS = [["free", "かぐ"], ["wall", "かべがみ"], ["floor", "ゆか"], ["win", "まど"], ["deco", "かざり"]];
function viewRoomEdit(u){
  const pl = placeNow(), room = roomNow(), sel = S.rSel && pl[S.rSel] ? ritemOf(S.rSel) : null, tab = S.eTab || "free";
  const own = RITEMS.filter(it => rOwned(it) && (tab === "free" ? isFreeItem(it) : it.s === tab));
  const cell = it => { const on = tab === "free" ? !!pl[it.id] : room[it.s] === it.id;
    return `<button class="witem ritem ${on ? "on" : ""} ${S.rSel === it.id ? "sel" : ""}" data-a="${tab === "free" ? (on ? "placeSel" : "placeAdd") : "rmPlace"}" data-id="${it.id}"><div class="rth">${roomThumb(it)}</div><b>${esc(it.n)}</b>${on ? `<small>${tab === "free" ? "おいてる" : "つかってる"}</small>` : ""}</button>`; };
  return `<div class="scene ouchi editing">${wTop()}
    <div class="wname"><span class="etag">🛏️ もようがえちゅう</span></div>
    <div class="room edit" id="ustage">${isoRoomSvg()}</div>
    ${sel ? `<div class="esel"><b>${sel.e} ${esc(sel.n)}</b><button class="btn ghost sm" data-a="placeFlip">↔ むき</button><button class="btn ghost sm" data-a="placePut">しまう</button><button class="x" data-a="placeSel" aria-label="えらぶのをやめる">×</button></div>`
      : `<p class="ehint">${tab === "free" ? "家具をドラッグして、すきなマスへ" : "えらぶと すぐかわるよ"}</p>`}
    <div class="epanel">
      <div class="ehd"><div class="chips">${ETABS.map(([k, n]) => `<button class="chip ${tab === k ? "on" : ""}" data-a="eTab" data-v="${k}">${n}</button>`).join("")}</div><button class="btn sm" data-a="roomEditDone">できた</button></div>
      <div class="eaway">${own.map(cell).join("")}<button class="witem ritem ebuy" data-a="roomOpen"><div class="rth">🛋️</div><b>かぐやさん</b><small>かいにいく</small></button></div>
    </div>
  </div>`;
}
/* おせわ：ごはん（毎日）・おやつ・あそぶ（日替わり） */
function openOsewa(){
  const u = uriState();
  const row = (e, n, sub, ok, act, off) => `<button class="drow ${ok ? "ok" : ""} ${off ? "off" : ""}" ${act}><span class="de">${e}</span><div class="t"><b>${n}</b><small>${sub}</small></div>${ok ? `<span class="dck">✓</span>` : off ? `<span class="offp">おやすみ</span>` : `<span class="go">›</span>`}</button>`;
  openSheetK("osewa", `<h3>🍠 おせわ<button class="x" data-a="close">×</button></h3>
    <div class="card daily" style="box-shadow:none;padding:0 4px">
    ${row("🍠", "ごはん", u.fedMe ? "きょうはあげたよ" : "まいにち ・ せいちょう+3", u.fedMe, u.fedMe ? "" : `data-a="feedGo"`)}
    ${row("🍰", "おやつ", dOn("snack") ? (snkToday(me()) ? "きょうはあげたよ" : "きょうのお楽しみ") : `次は ${dailyNext("snack")}`, !!snkToday(me()), `data-a="snackOpen"`, !dOn("snack") && !snkToday(me()))}
    ${row("🧸", "あそぶ", dOn("toy") ? (playedToday(me()) ? "きょうはあそんだよ" : toyTileSub()) : `次は ${dailyNext("toy")}`, playedToday(me()), `data-a="toysOpen"`, !dOn("toy"))}
    </div>`);
}
/* ごはん：シートを閉じて、部屋でごはんの演出 */
function feedGo(){ closeSheet(); S.tab = "uri"; render(); const b = document.createElement("button"); setTimeout(() => uriFeed(b), 60); }
function openDaily(){ openSheetK("daily", `<h3>📋 きょうのお楽しみ<button class="x" data-a="close">×</button></h3>${dailyHtml(true)}`); }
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
  { id:"uq",   n:"ものしりの木",     e:"🧩", c:"#b69ae0", bg:"#ece4fb", act:"qz" },
  { id:"qa",   n:"しつもんのベンチ", e:"💭", c:"#8bb7e6", bg:"#e1eefb", act:"qaOpen" },
  { id:"aisho", n:"あいしょうの泉",  e:"💯", c:"#a88fd9", bg:"#ece4fb", act:"quiz" },
  { id:"letter", n:"ゆうびんきょく", e:"💌", c:"#e98aa2", bg:"#fde3ea", act:"letterHub" },
  { id:"ticket", n:"おねがい屋さん", e:"🎟", c:"#e0b04f", bg:"#fbf0d2", act:"ticketsGot" }
];
function spotInfo(s){
  const done = dailyOf(s.id).done(me());
  if (s.id === "otsu") { const o = otsuOf(me()); if (otsuAway(o)) return { on: true, t: `🕒 あと${fmtLeft(o.back - Date.now())}` }; if (otsuBack(o)) return { on: true, t: "✨ かえってきたよ" }; }
  if (s.id === "game" && done) return { on: true, t: `${AC} きょう ${gameInfo(me()).last ?? 0}こ` };
  if (s.id === "jump" && done) return { on: true, t: `きょう ${jumpInfo(me()).last ?? 0}こ` };
  if (s.id === "omi" && done) return { on: true, t: `きょうは ${omikuji(today()).total}` };
  const pu = partnerUid();
  if (s.id === "letter" && lettersIn().length) return { on: true, t: `💌 ${lettersIn().length}通とどいてる`, hot: true };
  if (s.id === "ticket" && S.tickets.length) { const n = tkGot().filter(x => x.status === "new").length, u = tkGave().filter(x => x.status === "used").length;
    if (u) return { on: true, t: `つかわれたのが${u}枚`, hot: true }; if (n && !dOn("ticket")) return { on: true, t: `使えるのが${n}枚` }; }
  if (s.id === "aisho" && pu && dOn("aisho") && !done) { const w = QSETS.filter(x => qDone(x.id, pu) && !qDone(x.id, me())).length; if (w) return { on: true, t: `${esc(pName())}が${w}つ答えたよ`, hot: true }; }
  if (s.id === "qa" && pu && dOn("qa") && !done && qaAns(today(), pu)) return { on: true, t: `${esc(pName())}は答えたよ`, hot: true };
  if (done) return { on: true, t: "✓ きょうはできた" };
  if (!dOn(s.id)) return { on: false, t: `次は ${dailyNext(s.id)}` };
  return { on: true, t: "", hot: true };
}
function viewHiroba(){
  const all = SPOTS.map(s => ({ s, i: spotInfo(s) })), on = all.filter(x => x.i.on), off = all.filter(x => !x.i.on);
  return `<div class="scene hiroba">${wTop()}<div class="htl">きょうあいているところ</div>
    ${on.map(({ s, i }) => `<div class="spot">
      <div class="rib" style="background:${s.c}">${s.n}</div>
      <div class="pic" style="background:${s.bg}" data-a="${s.act}"><span>${s.e}</span></div>
      <div class="sgo">${i.t ? `<span class="tag2">${i.t}</span>` : ""}<button class="gob ${i.hot ? "hot" : ""}" data-a="${s.act}">行く！</button></div>
    </div>`).join("")}
    ${off.length ? `<div class="hoff"><div class="lbl2">きょうはおやすみ</div>${off.map(({ s, i }) => `<button class="hrow" data-a="${s.act}"><span class="e" style="background:${s.bg}">${s.e}</span><b>${s.n}</b><small>${i.t}</small></button>`).join("")}</div>` : ""}
  </div>`;
}

/* ---------- ショップ：ガチャの台とお店 ---------- */
const gFreeLeft = () => !S.needRules && S.pet && S.pet?.gfree?.[me()] !== today();
function viewShop(){
  const bal = S.pet?.acorns || 0, on = dOn("gacha");
  const mach = (i, free) => { const g = GACHAS[i], p = gachaPool(i + 1);
    return `<div class="mach"><div class="h">${free ? "1日1回 むりょうガチャ" : `${g.n}ガチャ`}<small>${free ? (gFreeLeft() ? "きょうはまだ引けるよ" : "またあした") : `${gachaHave(i + 1)} / ${p.length} あつめた`}</small></div>
      <div class="b"><div class="gm">${gachaMachine(i + 1).replace('id="gmach"', "")}</div><div class="r"><div class="lst">${free ? "ノーマルの中からひとつ" : esc(p.slice(0, 2).map(x => x.it.n).join("・")) + " など"}</div>
      ${free ? `<button class="pull free" data-a="gachaFree" ${gFreeLeft() ? "" : "disabled"}>ひく<em>むりょう</em></button>`
        : `<button class="pull" data-a="gachaTier" data-v="${i + 1}">ひく<em>${AC}${g.p}</em></button>`}</div></div></div>`; };
  const shop = (e, n, sub, act) => `<button class="srow" ${act}><span>${e}</span><b>${n}</b><small>${sub}</small></button>`;
  return `<div class="scene shop"><div class="awn"></div>${wTop()}<div class="sign">${AC} どんぐりガチャ</div>
    ${mach(0, true)}${on ? mach(0) + mach(1) + mach(2) : `<div class="moff">ほかのガチャは おやすみ<small>次は ${dailyNext("gacha")}</small></div>`}
    <div class="sign sm">🏪 おみせ</div>
    <div class="shops">
      ${shop("🎀", "きせかえやさん", "ふく・アクセサリー", `data-a="wardrobeShop"`)}
      ${shop("🛋️", "かぐやさん", "おうちのもようがえ", `data-a="roomOpen"`)}
      ${shop("🍰", "おやつやさん", dOn("snack") ? "きょうのお楽しみ" : `おやすみ ・ 次は${dailyNext("snack")}`, `data-a="snackOpen"`)}
      ${shop("🧸", "おもちゃやさん", dOn("toy") ? "きょうのお楽しみ" : `おやすみ ・ 次は${dailyNext("toy")}`, `data-a="toysOpen"`)}
    </div></div>`;
}
