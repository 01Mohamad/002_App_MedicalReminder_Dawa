import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Pill, Plus, Check, X, Clock, CalendarDays, Home, ClipboardList,
  Bell, Lock, Trash2, Minus, Delete, Settings as SettingsIcon,
  ShieldCheck, ChevronLeft, Sun, Package, PackagePlus, AlertTriangle,
} from "lucide-react";
import { db, ensureSignedIn } from "./firebase";
import {
  collection, doc, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc,
  deleteField, query, where, serverTimestamp, increment,
} from "firebase/firestore";

/* ============================================================
   دواء — Medication reminder (frontend prototype)
   Deep-pine + apricot "apothecary" theme · capsule motif
   In-memory state only (no backend yet)
   ============================================================ */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Baloo+Bhaijaan+2:wght@500;600;700;800&display=swap');

:root{
  --bg:#EAEFEB; --surface:#FFFFFF; --surface-2:#F6F9F6;
  --ink:#14211C; --muted:#5F6E68; --line:#E2E9E4;
  --primary:#1E5C4C; --primary-2:#2E8F73;
  --accent:#E4863A; --accent-soft:#FBEBD8;
  --danger:#C15A4E; --danger-soft:#F7E1DD;
  --shadow:0 18px 44px -22px rgba(20,50,40,.45);
  --disp:'Baloo Bhaijaan 2', system-ui, sans-serif;
  --body:'IBM Plex Sans Arabic', system-ui, sans-serif;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.stage{min-height:100dvh;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(120% 90% at 80% 0%,#DCE7E0 0%,#D2DED7 45%,#C9D6CF 100%);
  padding:0;font-family:var(--body);color:var(--ink)}
.app{position:relative;width:100%;max-width:430px;height:100dvh;background:var(--bg);
  overflow:hidden;display:flex;flex-direction:column}
@media(min-width:480px){
  .app{height:min(884px,94dvh);border-radius:36px;box-shadow:var(--shadow);
    outline:8px solid #10231D33}
  .stage{padding:22px}
}

/* generic */
.screen{flex:1;overflow-y:auto;overflow-x:hidden;padding:0 18px 118px;
  scrollbar-width:none}
.screen::-webkit-scrollbar{display:none}
.hd{padding:26px 2px 14px;display:flex;align-items:flex-end;justify-content:space-between}
.hd .eyebrow{font-size:12.5px;color:var(--muted);font-weight:500;letter-spacing:.02em}
.hd h1{font-family:var(--disp);font-weight:700;font-size:26px;margin:2px 0 0;line-height:1.1}
.iconbtn{width:42px;height:42px;border-radius:14px;border:1px solid var(--line);
  background:var(--surface);display:grid;place-items:center;color:var(--primary);
  cursor:pointer;flex:none}
.card{background:var(--surface);border:1px solid var(--line);border-radius:20px}
.soft{color:var(--muted)}

/* capsule pill visual */
.cap{width:38px;height:22px;border-radius:999px;display:flex;overflow:hidden;flex:none;
  box-shadow:inset 0 0 0 1px rgba(0,0,0,.05),inset 0 -2px 3px rgba(0,0,0,.06)}
.cap b{flex:1;display:block}
.cap.sm{width:30px;height:17px}

/* ---- progress hero ---- */
.hero{background:linear-gradient(160deg,var(--primary) 0%,#164A3D 100%);
  color:#EAF4EF;border-radius:26px;padding:22px 22px 20px;position:relative;overflow:hidden;
  box-shadow:0 20px 40px -24px rgba(20,70,55,.7)}
.hero::after{content:"";position:absolute;left:-40px;top:-50px;width:170px;height:170px;
  border-radius:50%;background:radial-gradient(circle,#3aa07f55,transparent 70%)}
.hero .lead{display:flex;justify-content:space-between;align-items:center;position:relative;z-index:1}
.hero .count{font-family:var(--disp);font-weight:800;font-size:40px;line-height:1}
.hero .count small{font-size:19px;font-weight:600;opacity:.7;margin-inline-start:4px}
.hero .lbl{font-size:13px;opacity:.85;margin-top:3px}
.ringwrap{position:relative;width:66px;height:66px}
.pbar{height:14px;border-radius:999px;background:#ffffff2e;overflow:hidden;margin-top:16px;position:relative;z-index:1}
.pbar i{display:block;height:100%;border-radius:999px;
  background:linear-gradient(90deg,#8BE0C0,#54C79E);transition:width .55s cubic-bezier(.2,.85,.2,1)}
.pips{display:flex;gap:5px;margin-top:12px;position:relative;z-index:1}
.pip{height:7px;flex:1;border-radius:999px;background:#ffffff33}
.pip.on{background:#9DE7C9}

/* ---- dose rows ---- */
.section-t{font-size:13px;color:var(--muted);font-weight:600;margin:24px 4px 10px}
.dose{display:flex;align-items:center;gap:13px;padding:14px 15px;margin-bottom:11px;
  animation:rise .5s both}
.dose .time{font-weight:600;font-size:14px;color:var(--ink);min-width:64px}
.dose .time span{display:block;font-size:11px;color:var(--muted);font-weight:500;margin-top:1px}
.dose .mid{flex:1;min-width:0}
.dose .mid .nm{font-weight:600;font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dose .mid .ds{font-size:12.5px;color:var(--muted);margin-top:1px}
.acts{display:flex;gap:8px}
.rnd{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;cursor:pointer;
  border:1px solid var(--line);background:var(--surface-2);color:var(--muted);transition:.15s}
.rnd.take.on{background:var(--primary);border-color:var(--primary);color:#fff}
.rnd.skip.on{background:#E1E5EB;border-color:#8B96A5;color:#5B6675}
.dose{position:relative;padding-inline-start:22px}
.dose .bar-accent{position:absolute;inset-inline-start:0;top:11px;bottom:11px;width:5px;border-radius:999px}
.dose.st-up{background:#FFF7E1;border-color:#F0D889}
.dose.st-due{background:#FBE6E1;border-color:#E8A99F}
.dose.st-taken{background:#DEF1E8;border-color:#9ED2BF}
.dose.st-miss{background:#E8EBF0;border-color:#BAC3CF}
.stpill{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;
  padding:2px 8px;border-radius:999px;margin-top:4px;line-height:1.4}
.legend{display:flex;gap:6px;flex-wrap:wrap;margin:0 2px 4px}
.lgd{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--muted);font-weight:600;
  background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:3px 9px}
.lgd i{width:9px;height:9px;border-radius:50%}
.next-tag{display:inline-flex;gap:5px;align-items:center;background:var(--accent-soft);
  color:#B4641F;font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:999px}

/* ---- meds list ---- */
.med{display:flex;align-items:center;gap:13px;padding:15px;margin-bottom:12px;cursor:pointer;transition:.15s}
.med:active{transform:scale(.99)}
.med .mid{flex:1;min-width:0}
.med .mid .nm{font-weight:600;font-size:16px}
.med .mid .sc{font-size:12.5px;color:var(--muted);margin-top:2px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.tag{background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:1px 7px;font-size:11.5px}
.addbtn{width:100%;padding:15px;border:1.5px dashed #C6D3CC;border-radius:18px;background:#ffffff88;
  color:var(--primary);font-family:var(--body);font-weight:600;font-size:15px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:8px}

/* ---- log ---- */
.week{display:flex;gap:7px;justify-content:space-between;margin-top:4px}
.wd{flex:1;text-align:center}
.wd .bar{height:74px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line);
  display:flex;align-items:flex-end;overflow:hidden}
.wd .bar i{display:block;width:100%;border-radius:12px 12px 0 0;
  background:linear-gradient(180deg,var(--primary-2),var(--primary))}
.wd .lb{font-size:11px;color:var(--muted);margin-top:6px}
.wd.today .lb{color:var(--primary);font-weight:700}
.stat{display:flex;gap:12px;margin-top:16px}
.stat .card{flex:1;padding:16px}
.stat .big{font-family:var(--disp);font-weight:800;font-size:28px;color:var(--primary);line-height:1}
.stat .k{font-size:12px;color:var(--muted);margin-top:5px}
.logrow{display:flex;align-items:center;gap:11px;padding:13px 15px;margin-bottom:9px}
.dot{width:9px;height:9px;border-radius:50%}

/* ---- settings ---- */
.set{padding:4px 0;margin-top:6px}
.setrow{display:flex;align-items:center;gap:13px;padding:15px;border-bottom:1px solid var(--line)}
.setrow:last-child{border-bottom:none}
.setrow .ico{width:38px;height:38px;border-radius:12px;background:var(--surface-2);
  display:grid;place-items:center;color:var(--primary);flex:none}
.setrow .t{flex:1}
.setrow .t b{font-weight:600;font-size:15px;display:block}
.setrow .t span{font-size:12.5px;color:var(--muted)}
.sw{width:46px;height:27px;border-radius:999px;background:#CFD9D3;position:relative;cursor:pointer;flex:none;transition:.2s}
.sw.on{background:var(--primary)}
.sw i{position:absolute;top:3px;inset-inline-end:3px;width:21px;height:21px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.sw.on i{inset-inline-end:22px}

/* ---- tabbar ---- */
.tabbar{position:absolute;inset-inline:0;bottom:0;height:74px;background:#ffffffee;
  backdrop-filter:blur(14px);border-top:1px solid var(--line);display:flex;padding:8px 10px 12px}
@media(min-width:480px){.tabbar{border-radius:0 0 36px 36px}}
.tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;justify-content:center;
  cursor:pointer;color:var(--muted);font-size:11px;font-weight:600;border:none;background:none;font-family:var(--body)}
.tab.on{color:var(--primary)}
.tab .dt{width:5px;height:5px;border-radius:50%;background:var(--primary);opacity:0;transition:.2s}
.tab.on .dt{opacity:1}

/* ---- PIN ---- */
.lock{position:absolute;inset:0;background:linear-gradient(165deg,#1E5C4C,#12332A);
  display:flex;flex-direction:column;align-items:center;justify-content:center;color:#EAF4EF;
  padding:34px;z-index:40;animation:fade .35s}
.lock .logo{width:70px;height:70px;border-radius:22px;background:#ffffff18;display:grid;place-items:center;
  box-shadow:inset 0 0 0 1px #ffffff22;margin-bottom:20px}
.lock h2{font-family:var(--disp);font-weight:700;font-size:24px;margin:0}
.lock p{opacity:.72;font-size:13.5px;margin:6px 0 0}
.dots{display:flex;gap:14px;margin:30px 0 8px}
.dots i{width:15px;height:15px;border-radius:50%;border:1.5px solid #ffffff66}
.dots i.f{background:#8BE0C0;border-color:#8BE0C0}
.dots.err{animation:shake .4s}
.keys{display:grid;grid-template-columns:repeat(3,72px);gap:14px;margin-top:22px}
.key{height:64px;border-radius:20px;background:#ffffff14;border:1px solid #ffffff1f;color:#fff;
  font-family:var(--disp);font-size:24px;font-weight:600;cursor:pointer;display:grid;place-items:center;transition:.12s}
.key:active{transform:scale(.94);background:#ffffff28}
.key.blank{background:none;border:none;cursor:default}
.hint{margin-top:22px;font-size:12.5px;opacity:.6}

/* ---- sheet ---- */
.scrim{position:absolute;inset:0;background:#0c1f1a66;z-index:50;animation:fade .25s;display:flex;align-items:flex-end}
@media(min-width:480px){.scrim{border-radius:36px}}
.sheet{width:100%;max-height:92%;overflow-y:auto;background:var(--bg);border-radius:26px 26px 0 0;
  padding:8px 20px 26px;animation:up .32s cubic-bezier(.2,.85,.2,1);scrollbar-width:none}
.sheet::-webkit-scrollbar{display:none}
.grab{width:44px;height:5px;border-radius:999px;background:#C7D3CD;margin:8px auto 6px}
.sheet h3{font-family:var(--disp);font-weight:700;font-size:20px;margin:6px 2px 2px}
.fld{margin-top:16px}
.fld label{font-size:13px;font-weight:600;color:var(--ink);display:block;margin-bottom:8px}
.inp{width:100%;padding:13px 14px;border-radius:14px;border:1px solid var(--line);background:var(--surface);
  font-family:var(--body);font-size:15px;color:var(--ink);outline:none}
.inp:focus{border-color:var(--primary-2)}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{padding:9px 14px;border-radius:12px;border:1px solid var(--line);background:var(--surface);
  font-family:var(--body);font-size:13.5px;font-weight:600;color:var(--muted);cursor:pointer;transition:.12s}
.chip.on{background:var(--primary);border-color:var(--primary);color:#fff}
.stepper{display:flex;align-items:center;gap:14px}
.stepper button{width:44px;height:44px;border-radius:13px;border:1px solid var(--line);background:var(--surface);
  color:var(--primary);display:grid;place-items:center;cursor:pointer}
.stepper .v{font-family:var(--disp);font-weight:700;font-size:22px;min-width:30px;text-align:center}
.timerow{display:flex;align-items:center;gap:10px;margin-bottom:9px}
.timerow .inp{flex:1}
.rmv{width:44px;height:44px;border-radius:13px;border:1px solid var(--danger-soft);background:var(--danger-soft);
  color:var(--danger);display:grid;place-items:center;cursor:pointer;flex:none}
.addtime{color:var(--primary);font-weight:600;font-size:13.5px;background:none;border:none;cursor:pointer;
  display:flex;align-items:center;gap:6px;padding:6px 2px}
.swatches{display:flex;gap:10px;flex-wrap:wrap}
.sw-c{padding:4px;border-radius:14px;border:2px solid transparent;cursor:pointer}
.sw-c.on{border-color:var(--primary)}
.save{width:100%;margin-top:22px;padding:16px;border-radius:16px;border:none;background:var(--primary);
  color:#fff;font-family:var(--disp);font-weight:700;font-size:16px;cursor:pointer}
.del{width:100%;margin-top:10px;padding:14px;border-radius:16px;border:1px solid var(--danger-soft);
  background:var(--danger-soft);color:var(--danger);font-family:var(--body);font-weight:600;font-size:15px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:8px}
.empty{text-align:center;padding:40px 20px;color:var(--muted)}
.empty .ic{width:64px;height:64px;border-radius:20px;background:var(--surface);border:1px solid var(--line);
  display:grid;place-items:center;margin:0 auto 14px;color:var(--primary-2)}

.cal{padding:16px}
.cal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
.cal-head h2{font-family:var(--disp);font-weight:700;font-size:18px;margin:0}
.cal-nav{width:38px;height:38px;border-radius:12px;border:1px solid var(--line);background:var(--surface-2);
  display:grid;place-items:center;color:var(--primary);cursor:pointer}
.cal-wd{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:6px}
.cal-wd span{text-align:center;font-size:10.5px;color:var(--muted);font-weight:600}
.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.cal-cell{aspect-ratio:1;border-radius:13px;background:var(--surface-2);border:1.5px solid transparent;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;transition:.12s}
.cal-cell .n{font-size:13.5px;font-weight:600;color:var(--ink)}
.cal-cell .d{width:6px;height:6px;border-radius:50%;background:transparent}
.cal-cell.cf{background:#DEF1E8}.cal-cell.cf .d{background:var(--primary)}
.cal-cell.cp{background:#FBF0DA}.cal-cell.cp .d{background:#D99A2B}
.cal-cell.cm{background:#EAEDF1}.cal-cell.cm .d{background:#5B6675}
.cal-cell.fut .n{color:#BAC7C0}
.cal-cell.blank{background:none;cursor:default}
.cal-cell.today{border-color:var(--primary)}
.cal-cell.sel{background:var(--primary);border-color:var(--primary)}
.cal-cell.sel .n{color:#fff}.cal-cell.sel .d{background:#8BE0C0!important}
.det-t{font-weight:700;font-size:15.5px;margin:22px 2px 12px;font-family:var(--disp)}
.mini{display:flex;gap:6px;margin-top:4px}
.mini span{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;color:var(--muted);font-weight:600}
.mini i{width:8px;height:8px;border-radius:50%}
.grp{margin-bottom:12px;overflow:hidden;padding:0}
.grp-head{width:100%;display:flex;align-items:center;gap:12px;padding:15px 15px 15px 22px;
  background:none;border:none;font-family:var(--body);cursor:pointer;position:relative;text-align:start}
.grp-time{font-weight:700;font-size:15px;color:var(--ink);min-width:58px}
.grp-time span{display:block;font-size:11px;color:var(--muted);font-weight:600;margin-top:1px}
.grp-info{flex:1;min-width:0}
.caps-row{display:flex;gap:4px;margin-bottom:5px;flex-wrap:wrap}
.grp-sub{font-size:12.5px;color:var(--muted);font-weight:500}
.chev{color:#9DAAA3;transition:.22s;flex:none}
.chev.op{transform:rotate(-90deg)}
.grp-body{padding:0 15px 10px;border-top:1px solid rgba(20,40,30,.06)}
.grp-body-top{display:flex;justify-content:flex-end;padding:10px 0 4px}
.allbtn{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:6px 12px;
  font-family:var(--body);font-size:12.5px;font-weight:600;color:var(--primary);cursor:pointer;
  display:flex;gap:5px;align-items:center}
.mline{display:flex;align-items:center;gap:11px;padding:12px 2px;border-bottom:1px solid rgba(20,40,30,.05)}
.mline:last-child{border-bottom:none}
.mline-mid{flex:1;min-width:0}
.mline-mid .nm{font-weight:600;font-size:15px}
.mline-mid .ds{font-size:12px;color:var(--muted);margin-top:1px}
.stpill.sm{margin-top:0;font-size:10px;padding:2px 7px}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes up{from{transform:translateY(100%)}to{transform:none}}
@keyframes shake{0%,100%{transform:none}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const CAPS = [
  { id: "blue",   l: "#4F86E0", r: "#DBE8FF" },
  { id: "apricot",l: "#E4863A", r: "#FBE6CE" },
  { id: "teal",   l: "#2E9E86", r: "#D2F0E7" },
  { id: "rose",   l: "#D66C7C", r: "#FADCE1" },
  { id: "violet", l: "#8579D2", r: "#E7E2FB" },
  { id: "amber",  l: "#D3A03E", r: "#F6ECCF" },
];
const capById = (id) => CAPS.find((c) => c.id === id) || CAPS[0];

const MONTHS = ["كانون الثاني","شباط","آذار","نيسان","أيار","حزيران","تموز","آب","أيلول","تشرين الأول","تشرين الثاني","كانون الأول"];
const WDAYS = ["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const WSHORT = ["أحد","إثن","ثلا","أرب","خمي","جمع","سبت"];

const fmt = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  const p = h < 12 ? "ص" : "م";
  let hr = h % 12; if (hr === 0) hr = 12;
  return `${hr}:${String(m).padStart(2, "0")} ${p}`;
};

// حالة الجرعة حسب الوقت والحالة
const STATE = {
  up:    { c: "#D99A2B", bg: "st-up",    l: "قريباً" },
  due:   { c: "#C15A4E", bg: "st-due",   l: "حان وقتها" },
  taken: { c: "#1E5C4C", bg: "st-taken", l: "أخذتها" },
  miss:  { c: "#5B6675", bg: "st-miss",  l: "ناقصة" },
};
function doseState(d, status, now) {
  const s = status[d.id];
  if (s === "taken") return "taken";
  if (s === "skipped") return "miss";
  if (d.missed) return "miss";                       // مؤجّلة من يوم سابق
  const [h, m] = d.time.split(":").map(Number);
  const dt = new Date(now); dt.setHours(h, m, 0, 0);
  return now >= dt ? "due" : "up";                   // إجا وقتها → أحمر · لسا → أصفر
}

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// YYYY-MM-DD محلي (بدون تحويل UTC) — يستخدم كمعرّف مستند سجل الحالة اليومي بفايرستور
const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const dateFromKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// عدد الأيام يلي مرقت من بداية الكورس (0 = يوم البداية نفسه)
function daysElapsed(m, today) {
  if (!m.startDate) return 0;
  return Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - dateFromKey(m.startDate)) / 86400000);
}

// هل الدواء لسا ضمن مدة العلاج (أو مستمر بدون نهاية)؟ بياخد بعين الاعتبار
// تاريخ بداية بالمستقبل كمان (لسا ما إجا وقته)
function isCourseActive(m, today) {
  const elapsed = daysElapsed(m, today);
  if (elapsed < 0) return false;
  if (m.durationDays == null) return true;
  return elapsed < m.durationDays;
}

const addDaysToKey = (key, n) => {
  const d = dateFromKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};

const fmtDateKey = (key) => {
  const d = dateFromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

// وصف نصي لحالة الكورس بالنسبة لليوم الحالي: لسا ما بلش / نشط (باقي كم يوم) / مستمر / خلص
function courseStatus(m, today) {
  if (!m.startDate) return null;
  const elapsed = daysElapsed(m, today);
  if (elapsed < 0) return { state: "upcoming", text: `رح يبلّش ${fmtDateKey(m.startDate)}` };
  if (m.durationDays == null) return { state: "ongoing", text: `بلّش ${fmtDateKey(m.startDate)} · مستمر` };
  const endKey = addDaysToKey(m.startDate, m.durationDays - 1);
  if (elapsed >= m.durationDays) return { state: "ended", text: `خلص الكورس بتاريخ ${fmtDateKey(endKey)}` };
  return { state: "active", text: `باقي ${m.durationDays - elapsed} يوم · بينتهي ${fmtDateKey(endKey)}` };
}

const LOW_STOCK_LIMIT = 4;

// معدّل الاستهلاك اليومي (حبة/كبسولة...) لتقدير قديش يوم باقي عالكمية
function dailyConsumption(m) {
  const perDay = m.dose * m.times.length;
  return m.type === "days" ? perDay * ((m.days?.length || 7) / 7) : perDay;
}

// عشوائي ثابت (نفس اليوم = نفس النتيجة) لتوليد سجل تجريبي للأيام الماضية
function hashUnit(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return (h % 100) / 100;
}

// تجميع الجرعات اللي بنفس الوقت بكرت واحد
function groupByTime(doses) {
  const map = {};
  doses.forEach((d) => { (map[d.time] = map[d.time] || []).push(d); });
  return Object.keys(map).sort().map((t) => ({ time: t, doses: map[t] }));
}
// حالة الكرت كامل حسب حالات أدويته
function summarize(states, total) {
  const taken = states.filter((s) => s === "taken").length;
  const key = taken === total ? "taken" : states.includes("due") ? "due" : states.includes("up") ? "up" : "miss";
  return { key, taken, total };
}

const Capsule = ({ id, sm }) => {
  const c = capById(id);
  return (
    <span className={"cap" + (sm ? " sm" : "")}>
      <b style={{ background: c.l }} /><b style={{ background: c.r }} />
    </span>
  );
};

const scheduleLabel = (m) => {
  const n = m.times.length;
  const per = n === 1 ? "مرة يومياً" : n === 2 ? "مرتين يومياً" : `${n} مرات يومياً`;
  return per;
};

export default function App() {
  const [locked, setLocked] = useState(true);
  const [tab, setTab] = useState("today");
  const [uid, setUid] = useState(null);
  const [meds, setMeds] = useState([]);
  const [status, setStatus] = useState({});      // doseId -> 'taken'|'skipped'
  const [sheet, setSheet] = useState(null);       // null | 'new' | med object
  const [stockSheet, setStockSheet] = useState(null); // null | med object (لإضافة كمية مشتراة)
  const [notifyOn, setNotifyOn] = useState(
    () => typeof window !== "undefined" && localStorage.getItem("notifyOn") === "1"
      && typeof Notification !== "undefined" && Notification.permission === "granted"
  );
  const notifiedRef = useRef(new Set());

  const now = new Date();
  const todayIdx = now.getDay();
  const todayKey = dateKey(now);

  // تسجيل دخول مجهول (uid ثابت لكل جهاز) مرة وحدة عند فتح التطبيق
  useEffect(() => { ensureSignedIn().then(setUid).catch(console.error); }, []);

  // مزامنة لائحة الأدوية مع Firestore
  useEffect(() => {
    if (!uid) return;
    const medsCol = collection(db, "users", uid, "meds");
    const unsub = onSnapshot(medsCol, (snap) => {
      setMeds(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [uid]);

  // مزامنة حالة جرعات اليوم (مستند واحد باليوم، بيتصفّر تلقائياً كل يوم جديد)
  useEffect(() => {
    if (!uid) return;
    const ref = doc(db, "users", uid, "statusLog", todayKey);
    const unsub = onSnapshot(ref, (snap) => setStatus(snap.data()?.entries || {}));
    return unsub;
  }, [uid, todayKey]);

  const todaysDoses = useMemo(() => {
    const list = [];
    meds.forEach((m) => {
      if (m.type === "days" && !m.days.includes(todayIdx)) return;
      if (!isCourseActive(m, now)) return;
      m.times.forEach((t) =>
        list.push({ id: `${m.id}__${t}`, medId: m.id, name: m.name, form: m.form, dose: m.dose, color: m.color, time: t })
      );
    });
    return list.sort((a, b) => a.time.localeCompare(b.time));
  }, [meds, todayIdx, todayKey]);

  const takenCount = todaysDoses.filter((d) => status[d.id] === "taken").length;
  const total = todaysDoses.length;
  const pct = total ? Math.round((takenCount / total) * 100) : 0;

  // على أندرويد كروم وأغلب متصفحات الموبايل، new Notification() مباشرة من الصفحة
  // بترمي خطأ صامت (لازم تمر عبر service worker). هاي الطريقة بتشتغل بكل مكان.
  const notifyUser = async (title, body) => {
    try {
      if (navigator.serviceWorker) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, { body, icon: "/pwa-192.png", badge: "/pwa-192.png", dir: "rtl", lang: "ar" });
        return;
      }
    } catch (e) { console.error("showNotification failed", e); }
    try { new Notification(title, { body, icon: "/pwa-192.png" }); } catch (e) { console.error("Notification failed", e); }
  };

  // تذكير محلي (بدون سيرفر): وقت التطبيق مفتوح، كل 30 ثانية بيفحص إذا في جرعة
  // إجا وقتها ولسا ما انأخذت وبيبعث إشعار مرة وحدة إلها. بيشتغل بس لما التطبيق
  // أو التبويب فاتح — مش قادر يوصل إشعار والتطبيق مسكّر بالكامل.
  useEffect(() => {
    if (!notifyOn) return;
    notifiedRef.current = new Set();
    const check = () => {
      const t = new Date();
      todaysDoses.forEach((d) => {
        if (status[d.id] || notifiedRef.current.has(d.id)) return;
        const [h, m] = d.time.split(":").map(Number);
        const due = new Date(t); due.setHours(h, m, 0, 0);
        if (t >= due && t - due < 60000) {
          notifiedRef.current.add(d.id);
          notifyUser(`وقت ${d.name}`, `${d.dose} ${d.form} — ${fmt(d.time)}`);
        }
      });
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, [notifyOn, todaysDoses, status]);

  // تنبيه لما الكمية المتبقية من أي دواء تقرب تخلص (LOW_STOCK_LIMIT حبات أو أقل).
  // بيبعث مرة وحدة بس لكل مرة توصل فيها الكمية لهالحد (مخزّن بـ localStorage عشان
  // ما يكرر نفس التنبيه كل ما يفتح التطبيق)
  useEffect(() => {
    if (!notifyOn) return;
    const KEY = "lowStockNotified";
    let notified;
    try { notified = new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { notified = new Set(); }
    let changed = false;
    meds.forEach((m) => {
      if (typeof m.stock !== "number") return;
      if (m.stock <= LOW_STOCK_LIMIT) {
        if (!notified.has(m.id)) {
          notified.add(m.id);
          changed = true;
          notifyUser(`الكمية قربت تخلص — ${m.name}`, `باقي ${m.stock} ${m.form} بس، لا تنسى تشتري`);
        }
      } else if (notified.has(m.id)) {
        notified.delete(m.id);
        changed = true;
      }
    });
    if (changed) localStorage.setItem(KEY, JSON.stringify([...notified]));
  }, [notifyOn, meds]);

  const toggleNotify = async () => {
    if (!notifyOn) {
      if (typeof Notification === "undefined") { alert("المتصفح ما بيدعم الإشعارات"); return; }
      const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (p !== "granted") { alert("لازم توافق على إذن الإشعارات من المتصفح عشان يشتغل التذكير"); return; }
      localStorage.setItem("notifyOn", "1");
      setNotifyOn(true);
    } else {
      localStorage.setItem("notifyOn", "0");
      setNotifyOn(false);
    }
  };

  const testNotify = async () => {
    if (typeof Notification === "undefined") { alert("المتصفح ما بيدعم الإشعارات"); return; }
    let p = Notification.permission;
    if (p !== "granted") p = await Notification.requestPermission();
    if (p !== "granted") { alert("لازم توافق على إذن الإشعارات أول"); return; }
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("دواء", { body: "هيك بيوصلك التذكير — تمام 👍", icon: "/pwa-192.png", dir: "rtl", lang: "ar" });
    } catch (e) {
      alert("صار خطأ: " + e.message);
    }
  };

  // بتعدّل كمية الدواء المتبقية (بس إذا كان متتبّعها أصلاً — يعني عندها رقم stock)
  const adjustStock = (medId, delta) => {
    const med = meds.find((m) => m.id === medId);
    if (!med || typeof med.stock !== "number" || !delta) return;
    updateDoc(doc(db, "users", uid, "meds", medId), { stock: increment(delta) }).catch(console.error);
  };

  const statusRef = () => doc(db, "users", uid, "statusLog", todayKey);
  const mark = (id, s) => {
    const wasTaken = status[id] === "taken";
    const clearing = status[id] === s;
    const willBeTaken = !clearing && s === "taken";
    setDoc(statusRef(), { date: todayKey, entries: { [id]: clearing ? deleteField() : s } }, { merge: true }).catch(console.error);
    if (wasTaken !== willBeTaken) {
      const medId = id.split("__")[0];
      const dose = meds.find((m) => m.id === medId)?.dose || 0;
      adjustStock(medId, willBeTaken ? -dose : dose);
    }
  };
  const markMany = (ids, s) => {
    const entries = {};
    const deltas = {};
    ids.forEach((id) => {
      const wasTaken = status[id] === "taken";
      const willBeTaken = s === "taken";
      entries[id] = s;
      if (wasTaken !== willBeTaken) {
        const medId = id.split("__")[0];
        const dose = meds.find((m) => m.id === medId)?.dose || 0;
        deltas[medId] = (deltas[medId] || 0) + (willBeTaken ? -dose : dose);
      }
    });
    setDoc(statusRef(), { date: todayKey, entries }, { merge: true }).catch(console.error);
    Object.entries(deltas).forEach(([medId, delta]) => adjustStock(medId, delta));
  };

  const saveMed = (data) => {
    const { id, ...rest } = data;
    if (id) updateDoc(doc(db, "users", uid, "meds", id), rest).catch(console.error);
    else addDoc(collection(db, "users", uid, "meds"), { ...rest, createdAt: serverTimestamp() }).catch(console.error);
    setSheet(null);
  };
  const delMed = (id) => {
    deleteDoc(doc(db, "users", uid, "meds", id)).catch(console.error);
    setSheet(null);
  };
  const addStock = (medId, qty) => {
    updateDoc(doc(db, "users", uid, "meds", medId), { stock: increment(qty) }).catch(console.error);
    setStockSheet(null);
  };

  if (!uid) {
    return (
      <div className="stage">
        <style>{CSS}</style>
        <div className="app" dir="rtl" style={{ display: "grid", placeItems: "center" }}>
          <span className="soft">...جاري التحميل</span>
        </div>
      </div>
    );
  }

  return (
    <div className="stage">
      <style>{CSS}</style>
      <div className="app" dir="rtl">
        {locked && <LockScreen onUnlock={() => setLocked(false)} />}

        {tab === "today" && (
          <TodayScreen now={now} todaysDoses={todaysDoses} missedDoses={[]} status={status} mark={mark} markMany={markMany}
            takenCount={takenCount} total={total} pct={pct} />
        )}
        {tab === "meds" && <MedsScreen meds={meds} now={now} onAdd={() => setSheet("new")} onEdit={(m) => setSheet(m)} onAddStock={(m) => setStockSheet(m)} />}
        {tab === "log" && <LogScreen meds={meds} liveStatus={status} now={now} uid={uid} />}
        {tab === "settings" && <SettingsScreen onLock={() => { setLocked(true); setTab("today"); }} medsCount={meds.length} notifyOn={notifyOn} onToggleNotify={toggleNotify} onTestNotify={testNotify} />}

        <nav className="tabbar">
          {[
            { k: "today", ic: Home, l: "اليوم" },
            { k: "meds", ic: Pill, l: "الأدوية" },
            { k: "log", ic: ClipboardList, l: "السجل" },
            { k: "settings", ic: SettingsIcon, l: "الإعدادات" },
          ].map((t) => (
            <button key={t.k} className={"tab" + (tab === t.k ? " on" : "")} onClick={() => setTab(t.k)}>
              <t.ic size={22} strokeWidth={2.1} />
              <span>{t.l}</span>
              <i className="dt" />
            </button>
          ))}
        </nav>

        {sheet && <MedSheet initial={sheet === "new" ? null : sheet} onClose={() => setSheet(null)} onSave={saveMed} onDelete={delMed} />}
        {stockSheet && <AddStockSheet med={stockSheet} onClose={() => setStockSheet(null)} onAdd={addStock} />}
      </div>
    </div>
  );
}

/* ---------------- Today ---------------- */
function TodayScreen({ now, todaysDoses, missedDoses = [], status, mark, markMany, takenCount, total, pct }) {
  const dateStr = `${WDAYS[now.getDay()]}، ${now.getDate()} ${MONTHS[now.getMonth()]}`;
  const stateOf = (d) => doseState(d, status, now);
  const openMissed = missedDoses.filter((d) => stateOf(d) === "miss");
  const groups = groupByTime(todaysDoses);
  const missedGroups = groupByTime(openMissed);
  const firstOpen = groups.findIndex((g) => g.doses.some((d) => stateOf(d) !== "taken"));
  return (
    <div className="screen">
      <div className="hd">
        <div>
          <div className="eyebrow">{dateStr}</div>
          <h1>جرعات اليوم</h1>
        </div>
        <div className="iconbtn"><Bell size={20} /></div>
      </div>

      <div className="legend">
        {["up", "due", "taken", "miss"].map((k) => (
          <span key={k} className="lgd"><i style={{ background: STATE[k].c }} />{STATE[k].l}</span>
        ))}
      </div>

      <div className="hero">
        <div className="lead">
          <div>
            <div className="count">{takenCount}<small>/ {total}</small></div>
            <div className="lbl">{total === 0 ? "ما في جرعات اليوم" : takenCount === total ? "خلّصت جرعات اليوم 🎉" : "جرعة مأخوذة"}</div>
          </div>
          <div className="ringwrap">
            <svg width="66" height="66" viewBox="0 0 66 66">
              <circle cx="33" cy="33" r="28" fill="none" stroke="#ffffff26" strokeWidth="7" />
              <circle cx="33" cy="33" r="28" fill="none" stroke="#8BE0C0" strokeWidth="7" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 28} strokeDashoffset={2 * Math.PI * 28 * (1 - pct / 100)}
                transform="rotate(-90 33 33)" style={{ transition: "stroke-dashoffset .6s" }} />
              <text x="33" y="38" textAnchor="middle" fontFamily="Baloo Bhaijaan 2" fontSize="17" fontWeight="700" fill="#EAF4EF">{pct}%</text>
            </svg>
          </div>
        </div>
        <div className="pbar"><i style={{ width: pct + "%" }} /></div>
      </div>

      {missedGroups.length > 0 && (
        <>
          <div className="section-t" style={{ color: "#5B6675" }}>ناقصة — لسا ما أخذتها</div>
          {missedGroups.map((g) => (
            <TimeGroup key={"m" + g.time} time={g.time} doses={g.doses} stateOf={stateOf}
              onTake={(id) => mark(id, "taken")} onSkip={(id) => mark(id, "skipped")}
              onAll={(ids) => markMany(ids, "taken")} defaultOpen />
          ))}
        </>
      )}

      <div className="section-t">كل جرعات اليوم</div>
      {groups.length === 0 ? (
        <div className="empty"><div className="ic"><Sun size={26} /></div>ما في جرعات مجدولة اليوم</div>
      ) : (
        groups.map((g, i) => (
          <TimeGroup key={g.time} time={g.time} doses={g.doses} stateOf={stateOf}
            onTake={(id) => mark(id, "taken")} onSkip={(id) => mark(id, "skipped")}
            onAll={(ids) => markMany(ids, "taken")} defaultOpen={i === firstOpen} />
        ))
      )}
    </div>
  );
}

function TimeGroup({ time, doses, stateOf, onTake, onSkip, onAll, defaultOpen }) {
  const [open, setOpen] = useState(!!defaultOpen);
  const states = doses.map(stateOf);
  const { key, taken, total } = summarize(states, doses.length);
  const meta = STATE[key];
  const interactive = !!onTake;
  return (
    <div className={"grp card " + meta.bg}>
      <button className="grp-head" onClick={() => setOpen((o) => !o)}>
        <span className="bar-accent" style={{ background: meta.c }} />
        <div className="grp-time">{fmt(time).split(" ")[0]}<span>{fmt(time).split(" ")[1]}</span></div>
        <div className="grp-info">
          <div className="caps-row">{doses.map((d, i) => <Capsule key={i} id={d.color} sm />)}</div>
          <div className="grp-sub">{doses.length} {doses.length === 1 ? "دواء" : "أدوية"} · أخذت {taken} من {total}</div>
        </div>
        <span className="stpill" style={{ background: meta.c + "22", color: meta.c }}>{meta.l}</span>
        <ChevronLeft size={18} className={"chev" + (open ? " op" : "")} />
      </button>
      {open && (
        <div className="grp-body">
          {interactive && (
            <div className="grp-body-top">
              <button className="allbtn" onClick={() => onAll(doses.map((d) => d.id))}><Check size={14} /> أخذت الكل</button>
            </div>
          )}
          {doses.map((d, i) => (
            <MedLine key={i} d={d} state={states[i]}
              onTake={interactive ? () => onTake(d.id) : null} onSkip={interactive ? () => onSkip(d.id) : null} />
          ))}
        </div>
      )}
    </div>
  );
}

function MedLine({ d, state, onTake, onSkip }) {
  const meta = STATE[state] || STATE.up;
  return (
    <div className="mline">
      <Capsule id={d.color} />
      <div className="mline-mid">
        <div className="nm">{d.name}</div>
        <div className="ds">{d.dose} {d.form}</div>
      </div>
      <span className="stpill sm" style={{ background: meta.c + "22", color: meta.c }}>
        {state === "taken" ? <Check size={11} /> : state === "miss" ? <X size={11} /> : <Clock size={11} />}{meta.l}
      </span>
      {onTake && (
        <div className="acts">
          <button className={"rnd skip" + (state === "miss" ? " on" : "")} onClick={onSkip} aria-label="تخطي"><X size={17} /></button>
          <button className={"rnd take" + (state === "taken" ? " on" : "")} onClick={onTake} aria-label="أخذتها"><Check size={17} /></button>
        </div>
      )}
    </div>
  );
}

function DoseRow({ d, now, status, mark, delay = 0, subtitle }) {
  const st = status[d.id];
  const state = doseState(d, status, now || new Date());
  const meta = STATE[state];
  return (
    <div className={"dose card " + meta.bg} style={{ animationDelay: `${delay}s` }}>
      <span className="bar-accent" style={{ background: meta.c }} />
      <div className="time">
        {fmt(d.time).split(" ")[0]}
        <span>{fmt(d.time).split(" ")[1]}{subtitle ? ` · ${subtitle}` : ""}</span>
      </div>
      <Capsule id={d.color} />
      <div className="mid">
        <div className="nm">{d.name}</div>
        <div className="ds">{d.dose} {d.form}</div>
        <span className="stpill" style={{ background: meta.c + "22", color: meta.c }}>
          {state === "taken" ? <Check size={12} /> : state === "miss" ? <X size={12} /> : <Clock size={12} />}
          {meta.l}
        </span>
      </div>
      <div className="acts">
        <button className={"rnd skip" + (st === "skipped" ? " on" : "")} onClick={() => mark(d.id, "skipped")} aria-label="تخطي"><X size={19} /></button>
        <button className={"rnd take" + (st === "taken" ? " on" : "")} onClick={() => mark(d.id, "taken")} aria-label="أخذتها"><Check size={19} /></button>
      </div>
    </div>
  );
}

/* ---------------- Meds ---------------- */
function MedsScreen({ meds, now, onAdd, onEdit, onAddStock }) {
  return (
    <div className="screen">
      <div className="hd">
        <div><div className="eyebrow">{meds.length} أدوية مسجّلة</div><h1>أدويتي</h1></div>
        <div className="iconbtn" onClick={onAdd}><Plus size={22} /></div>
      </div>

      {meds.map((m) => {
        const hasStock = typeof m.stock === "number";
        const daysLeft = hasStock ? Math.floor(m.stock / (dailyConsumption(m) || 1)) : null;
        const criticalStock = hasStock && m.stock <= LOW_STOCK_LIMIT;
        const course = courseStatus(m, now);
        const courseEnded = course?.state === "ended";
        return (
          <div key={m.id} className="med card" style={courseEnded ? { opacity: 0.55 } : undefined}>
            <div style={{ display: "flex", alignItems: "center", gap: 13, flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => onEdit(m)}>
              <Capsule id={m.color} />
              <div className="mid">
                <div className="nm">
                  {m.name}
                  {criticalStock && <AlertTriangle size={14} color="var(--danger)" style={{ verticalAlign: -2, marginInlineStart: 6 }} />}
                </div>
                <div className="sc">
                  <span>{scheduleLabel(m)}</span>
                  {m.times.map((t) => <span key={t} className="tag">{fmt(t)}</span>)}
                  {hasStock && (
                    <span className="tag" style={criticalStock ? { background: "var(--danger-soft)", color: "var(--danger)", borderColor: "var(--danger-soft)" } : undefined}>
                      {criticalStock ? "⚠ " : ""}باقي {m.stock} {m.form} (~{daysLeft} يوم)
                    </span>
                  )}
                  {course && <span className="tag">{course.text}</span>}
                </div>
              </div>
            </div>
            <button className="iconbtn" style={{ width: 36, height: 36 }} onClick={(e) => { e.stopPropagation(); onAddStock(m); }} aria-label="أضف كمية">
              <PackagePlus size={17} />
            </button>
          </div>
        );
      })}

      <button className="addbtn" onClick={onAdd}><Plus size={19} /> إضافة دواء</button>
    </div>
  );
}

/* ---------------- Add stock sheet ---------------- */
function AddStockSheet({ med, onClose, onAdd }) {
  const [qty, setQty] = useState(30);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <h3>أضف كمية — {med.name}</h3>
        {typeof med.stock === "number" && <p className="soft" style={{ margin: "4px 2px 0", fontSize: 13.5 }}>الكمية الحالية: {med.stock} {med.form}</p>}
        <div className="fld">
          <label>{`كم ${med.form} اشتريت؟`}</label>
          <input
            type="number" inputMode="numeric" min="1" className="inp"
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value.replace(/[^\d]/g, "")) || 1))}
          />
        </div>
        <button className="save" disabled={!qty} style={{ opacity: qty ? 1 : 0.5 }} onClick={() => onAdd(med.id, qty)}>إضافة للكمية</button>
      </div>
    </div>
  );
}

/* ---------------- Log (monthly calendar) ---------------- */
function LogScreen({ meds, liveStatus, now, uid }) {
  const [cur, setCur] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const [monthLog, setMonthLog] = useState({}); // dateKey -> entries {doseId: 'taken'|'skipped'}

  const isCurMonth = (y, m) => y === now.getFullYear() && m === now.getMonth();
  const go = (delta) => {
    let m = cur.m + delta, y = cur.y;
    if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
    setCur({ y, m });
    setSel(new Date(y, m, isCurMonth(y, m) ? now.getDate() : 1));
  };

  const daysInMonth = new Date(cur.y, cur.m + 1, 0).getDate();
  const firstWd = new Date(cur.y, cur.m, 1).getDay();

  // بيسحب سجل الحالة الحقيقي المخزّن بفايرستور لشهر الشهر المعروض
  useEffect(() => {
    if (!uid) return;
    const start = dateKey(new Date(cur.y, cur.m, 1));
    const end = dateKey(new Date(cur.y, cur.m, daysInMonth));
    const q = query(
      collection(db, "users", uid, "statusLog"),
      where("date", ">=", start),
      where("date", "<=", end)
    );
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.forEach((d) => { map[d.id] = d.data().entries || {}; });
      setMonthLog(map);
    });
    return unsub;
  }, [uid, cur.y, cur.m, daysInMonth]);

  const dayDoses = (dt) => {
    const wd = dt.getDay();
    const list = [];
    meds.forEach((m) => {
      if (m.type === "days" && !m.days.includes(wd)) return;
      if (!isCourseActive(m, dt)) return;
      m.times.forEach((t) => list.push({ id: `${m.id}__${t}`, medId: m.id, name: m.name, color: m.color, form: m.form, dose: m.dose, time: t }));
    });
    return list.sort((a, b) => a.time.localeCompare(b.time));
  };

  const statusFor = (dt, dose) => {
    const today = sameDay(dt, now);
    if (dt > now && !today) return "future";
    const recorded = today ? liveStatus : monthLog[dateKey(dt)];
    if (today) {
      const s = liveStatus[dose.id];
      if (s === "taken") return "taken";
      if (s === "skipped") return "miss";
      const [h, mm] = dose.time.split(":").map(Number);
      const d2 = new Date(now); d2.setHours(h, mm, 0, 0);
      return now >= d2 ? "due" : "up";
    }
    if (recorded && recorded[dose.id]) return recorded[dose.id] === "taken" ? "taken" : "miss";
    // ما في سجل حقيقي لهاليوم (قبل ما يستخدم حد التطبيق) → بيانات تجريبية ثابتة للعرض
    return hashUnit(`${dt.getMonth()}-${dt.getDate()}-${dose.name}-${dose.time}`) > 0.18 ? "taken" : "miss";
  };

  const dayClass = (day) => {
    const dt = new Date(cur.y, cur.m, day);
    const today = sameDay(dt, now);
    if (dt > now && !today) return "fut";
    const doses = dayDoses(dt);
    if (!doses.length) return "fut";
    const taken = doses.filter((d) => statusFor(dt, d) === "taken").length;
    if (taken === doses.length) return "cf";
    if (today) return taken > 0 ? "cp" : "fut";
    return taken > 0 ? "cp" : "cm";
  };

  // ملخّص الشهر (للأيام اللي عدّت + اليوم، بدون الجرعات المعلّقة)
  let sT = 0, sTot = 0, perfect = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(cur.y, cur.m, day);
    if (dt > now && !sameDay(dt, now)) continue;
    const doses = dayDoses(dt);
    if (!doses.length) continue;
    let tk = 0, decided = 0;
    doses.forEach((d) => { const s = statusFor(dt, d); if (s === "taken") { tk++; decided++; } else if (s === "miss") decided++; });
    sT += tk; sTot += decided;
    if (!sameDay(dt, now) && tk === doses.length) perfect++;
  }
  const adher = sTot ? Math.round((sT / sTot) * 100) : 0;

  const cells = [...Array(firstWd).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const selDoses = dayDoses(sel);
  const selFuture = sel > now && !sameDay(sel, now);
  const selLabel = sameDay(sel, now) ? "اليوم" : `${WDAYS[sel.getDay()]} ${sel.getDate()} ${MONTHS[sel.getMonth()]}`;

  return (
    <div className="screen">
      <div className="hd"><div><div className="eyebrow">سجل الالتزام</div><h1>التقويم</h1></div></div>

      <div className="stat">
        <div className="card"><div className="big">{adher}%</div><div className="k">التزام الشهر</div></div>
        <div className="card"><div className="big">{perfect}</div><div className="k">أيام كاملة</div></div>
        <div className="card"><div className="big">{sTot - sT}</div><div className="k">جرعات ناقصة</div></div>
      </div>

      <div className="card cal" style={{ marginTop: 14 }}>
        <div className="cal-head">
          <button className="cal-nav" onClick={() => go(1)} aria-label="الشهر الجاي"><ChevronLeft size={20} style={{ transform: "scaleX(-1)" }} /></button>
          <h2>{MONTHS[cur.m]} {cur.y}</h2>
          <button className="cal-nav" onClick={() => go(-1)} aria-label="الشهر اللي قبل"><ChevronLeft size={20} /></button>
        </div>
        <div className="cal-wd">{WSHORT.map((w, i) => <span key={i}>{w}</span>)}</div>
        <div className="cal-grid">
          {cells.map((day, i) => {
            if (day === null) return <div key={"b" + i} className="cal-cell blank" />;
            const dt = new Date(cur.y, cur.m, day);
            const cls = dayClass(day);
            const isToday = sameDay(dt, now);
            const isSel = sameDay(dt, sel);
            return (
              <div key={day} className={`cal-cell ${cls}${isToday ? " today" : ""}${isSel ? " sel" : ""}`} onClick={() => setSel(dt)}>
                <span className="n">{day}</span>
                <span className="d" />
              </div>
            );
          })}
        </div>
        <div className="mini">
          <span><i style={{ background: "var(--primary)" }} />كامل</span>
          <span><i style={{ background: "#D99A2B" }} />ناقص جزئياً</span>
          <span><i style={{ background: "#5B6675" }} />فايت</span>
        </div>
      </div>

      <div className="det-t">تفاصيل {selLabel}</div>
      {selFuture ? (
        <div className="empty"><div className="ic"><CalendarDays size={26} /></div>هاليوم لسا ما إجا</div>
      ) : selDoses.length === 0 ? (
        <div className="empty"><div className="ic"><CalendarDays size={26} /></div>ما في جرعات بهاليوم</div>
      ) : (
        groupByTime(selDoses).map((g) => (
          <TimeGroup key={g.time} time={g.time} doses={g.doses} stateOf={(d) => statusFor(sel, d)} defaultOpen />
        ))
      )}
    </div>
  );
}

function HistRow({ dose, state }) {
  const meta = STATE[state] || STATE.up;
  return (
    <div className={"dose card " + meta.bg}>
      <span className="bar-accent" style={{ background: meta.c }} />
      <div className="time">{fmt(dose.time).split(" ")[0]}<span>{fmt(dose.time).split(" ")[1]}</span></div>
      <Capsule id={dose.color} />
      <div className="mid">
        <div className="nm">{dose.name}</div>
        <div className="ds">{dose.dose} {dose.form}</div>
      </div>
      <span className="stpill" style={{ background: meta.c + "22", color: meta.c }}>
        {state === "taken" ? <Check size={12} /> : state === "miss" ? <X size={12} /> : <Clock size={12} />}
        {meta.l}
      </span>
    </div>
  );
}

/* ---------------- Settings ---------------- */
function SettingsScreen({ onLock, medsCount, notifyOn, onToggleNotify, onTestNotify }) {
  const [sound, setSound] = useState(true);

  return (
    <div className="screen">
      <div className="hd"><div><div className="eyebrow">إعدادات التطبيق</div><h1>الإعدادات</h1></div></div>

      <div className="card set">
        <div className="setrow">
          <div className="ico"><Bell size={19} /></div>
          <div className="t"><b>تنبيهات الدواء</b><span>إشعار عند كل موعد جرعة (وقت التطبيق مفتوح)</span></div>
          <div className={"sw" + (notifyOn ? " on" : "")} onClick={onToggleNotify}><i /></div>
        </div>
        <div className="setrow">
          <div className="ico"><Sun size={19} /></div>
          <div className="t"><b>صوت التنبيه</b><span>رنة عند وصول الإشعار</span></div>
          <div className={"sw" + (sound ? " on" : "")} onClick={() => setSound(!sound)}><i /></div>
        </div>
      </div>

      <button className="addbtn" style={{ marginTop: 14 }} onClick={onTestNotify}>
        <Bell size={18} /> جرب الإشعار الآن
      </button>

      <div className="card set" style={{ marginTop: 14 }}>
        <div className="setrow">
          <div className="ico"><Lock size={19} /></div>
          <div className="t"><b>تغيير رمز PIN</b><span>رمز الحماية عند الدخول</span></div>
          <ChevronLeft size={19} color="#B4C1BA" />
        </div>
        <div className="setrow">
          <div className="ico"><CalendarDays size={19} /></div>
          <div className="t"><b>المنطقة الزمنية</b><span>Asia / Amman (توقيت عمّان)</span></div>
        </div>
        <div className="setrow">
          <div className="ico"><ShieldCheck size={19} /></div>
          <div className="t"><b>الأدوية المسجّلة</b><span>{medsCount} أدوية</span></div>
        </div>
      </div>

      <button className="del" style={{ marginTop: 18, borderColor: "var(--line)", background: "var(--surface)", color: "var(--primary)" }} onClick={onLock}>
        <Lock size={18} /> قفل التطبيق
      </button>
      <div className="empty" style={{ padding: "20px 0 0", fontSize: 12 }}>دواء · نسخة تجريبية ٠.١</div>
    </div>
  );
}

/* ---------------- PIN lock ---------------- */
function LockScreen({ onUnlock }) {
  const DEMO = "9090";
  const [pin, setPin] = useState("");
  const [err, setErr] = useState(false);

  const press = (n) => {
    if (pin.length >= 4) return;
    const next = pin + n;
    setPin(next);
    if (next.length === 4) {
      if (next === DEMO) setTimeout(onUnlock, 180);
      else setTimeout(() => { setErr(true); setPin(""); setTimeout(() => setErr(false), 450); }, 120);
    }
  };
  const back = () => setPin((p) => p.slice(0, -1));

  return (
    <div className="lock">
      <div className="logo"><Pill size={34} color="#8BE0C0" /></div>
      <h2>أهلاً فيك</h2>
      <p>أدخل رمز PIN لفتح أدويتك</p>
      <div className={"dots" + (err ? " err" : "")}>
        {[0, 1, 2, 3].map((i) => <i key={i} className={pin.length > i ? "f" : ""} />)}
      </div>
      <div className="keys">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} className="key" onClick={() => press(String(n))}>{n}</button>)}
        <button className="key blank" />
        <button className="key" onClick={() => press("0")}>0</button>
        <button className="key" onClick={back}><Delete size={22} /></button>
      </div>
    </div>
  );
}

/* ---------------- Add / Edit sheet ---------------- */
const DURATIONS = [
  { k: "none", l: "بدون نهاية", days: null },
  { k: "10", l: "10 أيام", days: 10 },
  { k: "15", l: "15 يوم", days: 15 },
  { k: "30", l: "شهر", days: 30 },
  { k: "90", l: "3 أشهر", days: 90 },
  { k: "365", l: "سنة", days: 365 },
  { k: "custom", l: "تحديد بالأيام", days: "custom" },
];
const PRESET_DAYS = [10, 15, 30, 90, 365];

function MedSheet({ initial, onClose, onSave, onDelete }) {
  const [name, setName] = useState(initial?.name || "");
  const [form, setForm] = useState(initial?.form || "حبة");
  const [dose, setDose] = useState(initial?.dose || 1);
  const [color, setColor] = useState(initial?.color || "blue");
  const [type, setType] = useState(initial?.type || "times");
  const [times, setTimes] = useState(initial?.times || ["08:00"]);
  const [days, setDays] = useState(initial?.days || [0,1,2,3,4,5,6]);

  const [trackStock, setTrackStock] = useState(typeof initial?.stock === "number");
  const [stock, setStock] = useState(typeof initial?.stock === "number" ? initial.stock : 30);

  const [startDate, setStartDate] = useState(initial?.startDate || dateKey(new Date()));
  const [durKey, setDurKey] = useState(() => {
    if (initial?.durationDays == null) return "none";
    return PRESET_DAYS.includes(initial.durationDays) ? String(initial.durationDays) : "custom";
  });
  const [customDays, setCustomDays] = useState(
    initial?.durationDays && !PRESET_DAYS.includes(initial.durationDays) ? initial.durationDays : 15
  );

  const setTime = (i, v) => setTimes((t) => t.map((x, j) => (j === i ? v : x)));
  const addTime = () => setTimes((t) => [...t, "12:00"]);
  const rmTime = (i) => setTimes((t) => (t.length > 1 ? t.filter((_, j) => j !== i) : t));
  const toggleDay = (d) => setDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  const durationDays = durKey === "none" ? null : durKey === "custom" ? customDays : Number(durKey);
  const preview = startDate ? courseStatus({ startDate, durationDays }, new Date()) : null;

  const canSave = name.trim() && times.length > 0 && startDate;
  const submit = () => {
    onSave({
      id: initial?.id, name: name.trim(), form, dose, color, type,
      times: [...times].sort(),
      days: type === "days" ? days : [0,1,2,3,4,5,6],
      stock: trackStock ? stock : null,
      startDate,
      durationDays,
    });
  };

  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <h3>{initial ? "تعديل الدواء" : "إضافة دواء"}</h3>

        <div className="fld">
          <label>اسم الدواء</label>
          <input className="inp" value={name} placeholder="مثلاً: سيتال" onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="fld">
          <label>الشكل</label>
          <div className="chips">
            {["حبة", "كبسولة", "شراب", "إبرة", "بخّاخ"].map((f) => (
              <button key={f} className={"chip" + (form === f ? " on" : "")} onClick={() => setForm(f)}>{f}</button>
            ))}
          </div>
        </div>

        <div className="fld">
          <label>الجرعة (كم {form} كل مرة)</label>
          <div className="stepper">
            <button onClick={() => setDose((d) => Math.max(1, d - 1))}><Minus size={20} /></button>
            <span className="v">{dose}</span>
            <button onClick={() => setDose((d) => d + 1)}><Plus size={20} /></button>
          </div>
        </div>

        <div className="fld">
          <label>تتبّع الكمية المتبقية</label>
          <div className="chips">
            <button className={"chip" + (!trackStock ? " on" : "")} onClick={() => setTrackStock(false)}>ما بدي أتتبعها</button>
            <button className={"chip" + (trackStock ? " on" : "")} onClick={() => setTrackStock(true)}>بدي أتتبعها</button>
          </div>
          {trackStock && (
            <input
              type="number" inputMode="numeric" min="0" className="inp" style={{ marginTop: 12 }}
              value={stock}
              onChange={(e) => setStock(Math.max(0, Number(e.target.value.replace(/[^\d]/g, "")) || 0))}
            />
          )}
        </div>

        <div className="fld">
          <label>لون الكبسولة</label>
          <div className="swatches">
            {CAPS.map((c) => (
              <div key={c.id} className={"sw-c" + (color === c.id ? " on" : "")} onClick={() => setColor(c.id)}>
                <Capsule id={c.id} />
              </div>
            ))}
          </div>
        </div>

        <div className="fld">
          <label>الجدول</label>
          <div className="chips">
            {[{ k: "times", l: "أوقات محددة" }, { k: "days", l: "أيام محددة" }].map((o) => (
              <button key={o.k} className={"chip" + (type === o.k ? " on" : "")} onClick={() => setType(o.k)}>{o.l}</button>
            ))}
          </div>
        </div>

        {type === "days" && (
          <div className="fld">
            <label>أيام الأسبوع</label>
            <div className="chips">
              {WDAYS.map((d, i) => (
                <button key={i} className={"chip" + (days.includes(i) ? " on" : "")} onClick={() => toggleDay(i)}>{WSHORT[i]}</button>
              ))}
            </div>
          </div>
        )}

        <div className="fld">
          <label>مواعيد الجرعات</label>
          {times.map((t, i) => (
            <div key={i} className="timerow">
              <input type="time" className="inp" value={t} onChange={(e) => setTime(i, e.target.value)} />
              <button className="rmv" onClick={() => rmTime(i)}><Trash2 size={18} /></button>
            </div>
          ))}
          <button className="addtime" onClick={addTime}><Plus size={16} /> إضافة موعد</button>
        </div>

        <div className="fld">
          <label>تاريخ بداية العلاج</label>
          <input type="date" className="inp" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <p className="soft" style={{ fontSize: 12.5, margin: "6px 2px 0" }}>حط تاريخ أول يوم أخذت فيه الدواء فعلياً — حتى لو كان قبل ما تضيفه هون</p>
        </div>

        <div className="fld">
          <label>مدة العلاج</label>
          <div className="chips">
            {DURATIONS.map((d) => (
              <button key={d.k} className={"chip" + (durKey === d.k ? " on" : "")} onClick={() => setDurKey(d.k)}>{d.l}</button>
            ))}
          </div>
          {durKey === "custom" && (
            <div className="stepper" style={{ marginTop: 12 }}>
              <button onClick={() => setCustomDays((d) => Math.max(1, d - 1))}><Minus size={20} /></button>
              <span className="v">{customDays} يوم</span>
              <button onClick={() => setCustomDays((d) => d + 1)}><Plus size={20} /></button>
            </div>
          )}
          {preview && (
            <div className="tag" style={{ display: "inline-block", marginTop: 12, padding: "8px 12px" }}>{preview.text}</div>
          )}
        </div>

        <button className="save" disabled={!canSave} style={{ opacity: canSave ? 1 : 0.5 }} onClick={submit}>
          {initial ? "حفظ التعديلات" : "إضافة الدواء"}
        </button>
        {initial && (
          <button className="del" onClick={() => onDelete(initial.id)}><Trash2 size={18} /> حذف الدواء</button>
        )}
      </div>
    </div>
  );
}
