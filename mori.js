"use strict";
/* ウリログ：もり（外の景色・🎁発見・外のもようがえ）
   ファイルの分け方：core.js（共通の道具・状態）→ 各機能 → events.js（ボタン）→ boot.js（Firebase につないで起動）
   どのファイルの関数・変数も、ほかのファイルからそのまま使える（ふつうの <script> で順に読み込む）
   ・置物は場所（s）ごとに1つ。持っているもの pet.oitems、置いているもの pet.mori（場所 → id）
   ・🎁はひとり1日1回（pet.find[uid] = 日付）。どんぐり 3〜8こ、ときどき置物 */
const MSLOTS = { back: "おく", big: "みぎ", water: "みずべ", seat: "ひだり", small: "こもの" };
const MPOS = { back: [86, 150], big: [300, 330], water: [300, 560], seat: [100, 600], small: [330, 440] };
const OITEMS = [
  { id:"m_tree",    s:"back",  n:"まるい木",       e:"🌳", p:0 },
  { id:"m_sakura",  s:"back",  n:"さくらの木",     e:"🌸", p:45 },
  { id:"m_pine",    s:"back",  n:"もみの木",       e:"🌲", p:40 },
  { id:"m_mush",    s:"big",   n:"おおきなきのこ", e:"🍄", p:0 },
  { id:"m_tent",    s:"big",   n:"テント",         e:"⛺", p:50 },
  { id:"m_house",   s:"big",   n:"ちいさなおうち", e:"🏡", p:70 },
  { id:"m_pond",    s:"water", n:"いけ",           e:"💧", p:0 },
  { id:"m_flower",  s:"water", n:"はなばたけ",     e:"🌷", p:35 },
  { id:"m_fount",   s:"water", n:"ふんすい",       e:"⛲", p:60 },
  { id:"m_stump",   s:"seat",  n:"きりかぶ",       e:"🪵", p:0 },
  { id:"m_bench",   s:"seat",  n:"ベンチ",         e:"🪑", p:30 },
  { id:"m_swing",   s:"seat",  n:"ブランコ",       e:"🎠", p:55 },
  { id:"m_post",    s:"small", n:"ゆうびんうけ",   e:"📮", p:25 },
  { id:"m_scare",   s:"small", n:"かかし",         e:"🌾", p:30 },
  { id:"m_snow",    s:"small", n:"ゆきだるま",     e:"⛄", p:30, m:[12, 1, 2] }
];
const MDEF = { back: "m_tree", big: "m_mush", water: "m_pond", seat: "m_stump" };
const oitemOf = id => OITEMS.find(x => x.id === id);
const oOwned = it => !it.p || !!S.pet?.oitems?.[it.id];
const moriNow = () => { const r = { ...MDEF, ...(S.pet?.mori || {}) }; Object.keys(r).forEach(k => { if (!r[k] || !oitemOf(r[k])) delete r[k]; }); return r; };

/* 置物の絵（足もとが 0,0） */
function oItemSvg(id){
  const O = `stroke="#5d4650" stroke-width="3" stroke-linejoin="round"`;
  switch (id) {
    case "m_tree": return `<rect x="-9" y="-50" width="18" height="50" rx="5" fill="#b98a5e" ${O}/><circle cy="-80" r="44" fill="#8fcf8f" ${O}/><circle cx="-18" cy="-94" r="11" fill="#a9dca6"/>`;
    case "m_sakura": return `<rect x="-9" y="-50" width="18" height="50" rx="5" fill="#a0745a" ${O}/><circle cy="-82" r="44" fill="#f9c6d4" ${O}/>${[[-20, -96], [14, -100], [22, -70], [-14, -66], [0, -84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join("")}`;
    case "m_pine": return `<rect x="-8" y="-26" width="16" height="26" fill="#a0745a" ${O}/><path d="M0 -130 L40 -60 H20 L48 -24 H-48 L-20 -60 H-40Z" fill="#6fb38a" ${O}/><circle cx="-10" cy="-70" r="4" fill="#fde68a"/><circle cx="14" cy="-46" r="4" fill="#f4a3b8"/>`;
    case "m_mush": return `<rect x="-18" y="-62" width="36" height="62" rx="12" fill="#fff8e3" ${O}/><path d="M-74 -56 C-70 -120 70 -120 74 -56Z" fill="#e98aa2" ${O}/><circle cx="-34" cy="-80" r="11" fill="#fff"/><circle cx="20" cy="-94" r="9" fill="#fff"/><circle cx="44" cy="-70" r="8" fill="#fff"/>`;
    case "m_tent": return `<path d="M-70 0 L0 -96 L70 0Z" fill="#ffe6a6" ${O}/><path d="M0 -96 L-22 0 H22Z" fill="#f4a3b8" ${O}/><path d="M0 -96 L0 -110 L18 -104 L0 -98" fill="#e98aa2" ${O}/>`;
    case "m_house": return `<rect x="-54" y="-64" width="108" height="64" rx="6" fill="#fff6ea" ${O}/><path d="M-66 -60 L0 -112 L66 -60Z" fill="#e98aa2" ${O}/><rect x="-14" y="-38" width="28" height="38" rx="12" fill="#c99b6f" ${O}/><rect x="22" y="-48" width="20" height="18" rx="3" fill="#bfe6f6" ${O}/>`;
    case "m_pond": return `<ellipse rx="82" ry="34" fill="#bfe6f6" ${O}/><path d="M-30 -6 q10 -6 20 0" stroke="#fff" stroke-width="3" fill="none"/><ellipse cx="30" cy="8" rx="14" ry="5" fill="#8fcf8f"/>`;
    case "m_flower": return `<ellipse rx="80" ry="30" fill="#b7dd9c" ${O}/>${[[-50, -4, "#f4a3b8"], [-24, 8, "#fde68a"], [0, -8, "#fff"], [24, 6, "#c7b8ef"], [50, -4, "#f4a3b8"], [-8, 14, "#f9b6c7"]].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><path d="M0 0 V-16" stroke="#6fb38a" stroke-width="3"/><circle cy="-20" r="7" fill="${c}" ${O}/></g>`).join("")}`;
    case "m_fount": return `<ellipse rx="70" ry="24" fill="#d8eef7" ${O}/><rect x="-10" y="-56" width="20" height="50" rx="6" fill="#fff" ${O}/><ellipse cy="-56" rx="30" ry="9" fill="#bfe6f6" ${O}/><path d="M0 -60 q-18 -26 -30 0M0 -60 q18 -26 30 0" stroke="#7fc6e6" stroke-width="4" fill="none"/>`;
    case "m_stump": return `<path d="M-40 -14 L-40 14 C-40 26 40 26 40 14 L40 -14Z" fill="#c99b6f" ${O}/><ellipse cy="-14" rx="40" ry="13" fill="#f0d2aa" ${O}/><ellipse cy="-14" rx="22" ry="6" fill="none" stroke="#c99b6f" stroke-width="2"/>`;
    case "m_bench": return `<rect x="-56" y="-44" width="112" height="16" rx="5" fill="#e0b184" ${O}/><rect x="-60" y="-24" width="120" height="12" rx="4" fill="#c99b6f" ${O}/><path d="M-48 -12 V12M48 -12 V12" stroke="#5d4650" stroke-width="6" stroke-linecap="round"/>`;
    case "m_swing": return `<path d="M-52 10 L-40 -100 H40 L52 10" fill="none" stroke="#c99b6f" stroke-width="8" stroke-linecap="round"/><path d="M-14 -100 V-30M14 -100 V-30" stroke="#5d4650" stroke-width="2.5"/><rect x="-22" y="-32" width="44" height="10" rx="4" fill="#f4a3b8" ${O}/>`;
    case "m_post": return `<rect x="-5" y="-40" width="10" height="40" fill="#c99b6f" ${O}/><rect x="-24" y="-76" width="48" height="38" rx="14" fill="#e98aa2" ${O}/><rect x="-12" y="-62" width="24" height="5" rx="2" fill="#5d4650"/>`;
    case "m_scare": return `<path d="M0 0 V-70M-36 -58 H36" stroke="#c99b6f" stroke-width="7" stroke-linecap="round"/><circle cy="-82" r="16" fill="#fff8e3" ${O}/><path d="M-26 -90 L0 -112 L26 -90Z" fill="#e3a35c" ${O}/><rect x="-18" y="-60" width="36" height="34" rx="6" fill="#a6d9c4" ${O}/>`;
    case "m_snow": return `<circle cy="-28" r="28" fill="#fff" ${O}/><circle cy="-72" r="20" fill="#fff" ${O}/><path d="M-18 -86 H18 V-96 H-18Z" fill="#e98aa2" ${O}/><circle cx="-6" cy="-74" r="2.5" fill="#5d4650"/><circle cx="6" cy="-74" r="2.5" fill="#5d4650"/><path d="M0 -68 l10 3 -10 3z" fill="#f6a94a"/>`;
  }
  return "";
}
function moriBgSvg(m){
  m = m || moriNow();
  const bush = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-30 10 C-34 -6 -18 -14 -10 -6 C-6 -18 12 -18 14 -6 C24 -12 36 0 30 10Z" fill="#9fd49a" stroke="#5d4650" stroke-width="2.5"/><circle cx="-8" cy="0" r="3" fill="#f4a3b8"/><circle cx="12" cy="2" r="3" fill="#fff"/></g>`;
  const ac = (x, y) => `<g transform="translate(${x} ${y})"><ellipse rx="7" ry="9" fill="#b5713f"/><path d="M-8 -4 C-8 -12 8 -12 8 -4Z" fill="#7e5230"/></g>`;
  const night = rSky().night;
  const order = Object.keys(MPOS).sort((a, b) => MPOS[a][1] - MPOS[b][1]);
  return `<svg class="morisvg" viewBox="0 0 400 760" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <rect width="400" height="760" fill="${night ? "#a9c7a0" : "#cfe8bc"}"/>
    <path d="M0 0 H400 V200 C300 230 100 170 0 220Z" fill="${night ? "#97b98d" : "#b9dfa6"}"/>
    <path d="M170 760 C150 650 260 580 210 480 C160 400 250 330 230 220 C220 160 260 120 250 40" stroke="#f3e6cf" stroke-width="70" fill="none" stroke-linecap="round"/>
    ${bush(330, 130)}${bush(40, 380)}${bush(380, 680)}${ac(150, 420)}${ac(270, 500)}${ac(90, 470)}
    ${order.map(s => m[s] ? `<g transform="translate(${MPOS[s][0]} ${MPOS[s][1]})">${oItemSvg(m[s])}</g>` : "").join("")}
    ${night ? `<rect width="400" height="760" fill="#24305e" opacity=".18"/>` : ""}
  </svg>`;
}
/* 🎁：毎日ちがう場所に落ちている */
const moriFindLeft = () => !S.needRules && !!S.pet && S.pet?.find?.[me()] !== today();
function moriFindPos(){ const R = omiRand(`${S.roomId}:${me()}:${today()}:find`); return [8 + Math.floor(R() * 60), 40 + Math.floor(R() * 26)]; }
async function moriFind(){
  if (!moriFindLeft()) return;
  const R = Math.random(), notOwned = OITEMS.filter(it => it.p && !oOwned(it) && (!it.m || it.m.includes(new Date().getMonth() + 1)));
  const item = R < .15 && notOwned.length ? notOwned[Math.floor(Math.random() * notOwned.length)] : null;
  const ac = item ? 0 : 3 + Math.floor(Math.random() * 6);
  try {
    await setDoc(petRef(), { find: { [me()]: today() }, ...(ac ? { acorns: increment(ac) } : {}), ...(item ? { oitems: { [item.id]: true } } : {}) }, { merge: true });
    S.pet = { ...(S.pet || {}), find: { ...(S.pet?.find || {}), [me()]: today() }, acorns: (S.pet?.acorns || 0) + ac, ...(item ? { oitems: { ...(S.pet?.oitems || {}), [item.id]: true } } : {}) };
    render();
    uriFx(item ? [item.e, "✨"] : ["🌰", "✨"], 5);
    uriSay(item ? `${item.n}をみつけたぷぎ！` : `どんぐり${ac}こ、みつけたぷぎ！`);
    toast(item ? `🎁 ${item.e} ${item.n}をみつけた！もようがえで置けるよ` : `🎁 どんぐりを${ac}こみつけた！`);
  } catch (e) { toast("ひろえませんでした（" + (e.code || e.message) + "）"); }
}
function viewMori(){
  if (S.needRules) return `<div class="card"><p class="muted">うりぼーを使うには、Firebaseのルール更新が必要です</p></div>`;
  const u = uriState(), [gx, gy] = moriFindPos(), say = S.uriSay || "";
  return `<div class="scene mori ${S.mEdit ? "editing" : ""}">${wTop()}${S.mEdit ? `<div class="wname"><span class="etag">🍄 もようがえちゅう</span></div>` : ""}
    <div class="mstage" id="ustage">${moriBgSvg()}${uriDecoHtml()}
      <div class="mwalk"><div class="uri s${Math.min(u.st, 5)} ${u.mood === "sleep" ? "sleep" : "idle"}" id="uri" data-a="uriTap">${uriSvg(u.st, u.mood, uw())}</div></div>
      <div class="ububble" id="ububble" ${say ? "" : "hidden"}>${esc(say)}</div>
      ${moriFindLeft() ? `<button class="gift" data-a="moriFind" style="left:${gx}%;top:${gy}%">🎁</button>` : ""}
    </div>
    ${S.mEdit ? moriTray() : `${moriFindLeft() ? `<button class="found" data-a="moriFind"><span class="c">🔍</span>発見！</button>` : ""}
    <div class="wside r">${rbtn("📖", "きろく帳", `data-a="kiroku"`)}</div>
    <div class="wbig"><button class="big" data-a="wardrobeHave"><span>🎀</span>きせかえ</button><button class="big wd" data-a="moriDeco"><span>🍄</span>もようがえ</button></div>`}
  </div>`;
}
/* 外のもようがえ：画面の下のトレイで、場所ごとに1つ（買う・置く・はずす） */
function moriTray(){
  const m = moriNow(), bal = S.pet?.acorns || 0, mon = new Date().getMonth() + 1, sl = S.mSlot && S.mSlot !== "all" ? S.mSlot : "back";
  const list = OITEMS.filter(it => it.s === sl && (oOwned(it) || !it.m || it.m.includes(mon))).sort((a, b) => oOwned(b) - oOwned(a));
  const cell = it => { const on = m[it.s] === it.id, own = oOwned(it);
    return `<button class="witem ritem ${on ? "on" : ""} ${!own && bal < it.p ? "poor" : ""}" data-a="${own ? "moriPut" : "moriBuy"}" data-id="${it.id}"><div class="rth"><svg viewBox="-90 -140 180 170">${oItemSvg(it.id)}</svg></div><b>${esc(it.n)}</b><small>${on ? "おいてる" : own ? "もってる" : `${AC}${it.p}${it.m ? " 期間限定" : ""}`}</small></button>`; };
  return `<div class="epanel">
      <div class="ehd"><div class="chips">${Object.entries(MSLOTS).map(([k, n]) => `<button class="chip ${sl === k ? "on" : ""}" data-a="mSlot" data-v="${k}">${n}</button>`).join("")}</div><button class="btn sm" data-a="moriDecoDone">できた</button></div>
      <div class="eaway">${list.map(cell).join("")}</div>
    </div>`;
}
async function moriPut(id){
  const it = oitemOf(id); if (!it) return;
  const cur = moriNow()[it.s], v = cur === id ? "" : id;
  S.pet = { ...(S.pet || {}), mori: { ...(S.pet?.mori || {}), [it.s]: v } };
  render();
  try { await setDoc(petRef(), { mori: { [it.s]: v } }, { merge: true }); } catch (e) { toast("おけませんでした（" + (e.code || e.message) + "）"); }
}
async function moriBuy(id){
  const it = oitemOf(id), bal = S.pet?.acorns || 0; if (!it || oOwned(it)) return;
  if (bal < it.p) { toast(`どんぐりがあと${it.p - bal}こ足りないよ`); return; }
  try {
    await setDoc(petRef(), { acorns: increment(-it.p), oitems: { [id]: true }, mori: { [it.s]: id } }, { merge: true });
    S.pet = { ...(S.pet || {}), acorns: bal - it.p, oitems: { ...(S.pet?.oitems || {}), [id]: true }, mori: { ...(S.pet?.mori || {}), [it.s]: id } };
    toast(`${it.e} ${it.n}をおいたよ！`); render();
  } catch (e) { toast("かえませんでした（" + (e.code || e.message) + "）"); }
}
