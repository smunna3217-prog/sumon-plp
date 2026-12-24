"use strict";

/* নমুনা ডেটা — আসল PLP ফাইল যোগ করতে এখানে নতুন আইটেম বসান।
   file: আসল .plp ফাইলের লিংক (খালি থাকলে নমুনা বার্তা দেখাবে) */
const SAMPLES = [
  {id:1,title:"ব্রেকিং নিউজ পোস্টার",cat:"সংবাদ",icon:"📰",c1:"#b91c1c",c2:"#7f1d1d",views:329,downloads:121,size:"২.৪ MB",date:"২৪ ডিসেম্বর ২০২৬",file:""},
  {id:2,title:"ঈদ মোবারক পোস্টার",cat:"ইসলামিক",icon:"🌙",c1:"#047857",c2:"#064e3b",views:334,downloads:148,size:"১.৯ MB",date:"২৪ ডিসেম্বর ২০২৬",file:""},
  {id:3,title:"পণ্য বিজ্ঞাপন পোস্টার",cat:"ব্যবসা",icon:"💼",c1:"#ea580c",c2:"#9a3412",views:516,downloads:203,size:"৩.১ MB",date:"২৩ ডিসেম্বর ২০২৬",file:""},
  {id:4,title:"শুভ জন্মদিন কার্ড",cat:"জন্মদিন",icon:"🎂",c1:"#db2777",c2:"#831843",views:385,downloads:167,size:"১.৬ MB",date:"২৩ ডিসেম্বর ২০২৬",file:""},
  {id:5,title:"লাইভ সংবাদ পোস্টার",cat:"সংবাদ",icon:"🎙️",c1:"#991b1b",c2:"#450a0a",views:274,downloads:98,size:"২.২ MB",date:"২২ ডিসেম্বর ২০২৬",file:""},
  {id:6,title:"রমজান মোবারক পোস্টার",cat:"ইসলামিক",icon:"🕌",c1:"#15803d",c2:"#14532d",views:642,downloads:290,size:"২.৮ MB",date:"২২ ডিসেম্বর ২০২৬",file:""},
  {id:7,title:"জুম্মা মোবারক পোস্টার",cat:"ইসলামিক",icon:"🤲",c1:"#0f766e",c2:"#134e4a",views:458,downloads:211,size:"১.৮ MB",date:"২১ ডিসেম্বর ২০২৬",file:""},
  {id:8,title:"অফার বিজ্ঞাপন পোস্টার",cat:"ব্যবসা",icon:"🏷️",c1:"#2563eb",c2:"#1e3a8a",views:391,downloads:154,size:"২.৫ MB",date:"২১ ডিসেম্বর ২০২৬",file:""},
  {id:9,title:"জন্মদিনের শুভেচ্ছা",cat:"জন্মদিন",icon:"🎉",c1:"#9333ea",c2:"#581c87",views:229,downloads:87,size:"১.৪ MB",date:"২০ ডিসেম্বর ২০২৬",file:""},
  {id:10,title:"নতুন বছর পোস্টার",cat:"অন্যান্য",icon:"✨",c1:"#0891b2",c2:"#164e63",views:310,downloads:126,size:"২.০ MB",date:"২০ ডিসেম্বর ২০২৬",file:""},
  {id:11,title:"সার্টিফিকেট ডিজাইন",cat:"অন্যান্য",icon:"🏆",c1:"#b45309",c2:"#78350f",views:503,downloads:238,size:"৩.৪ MB",date:"১৯ ডিসেম্বর ২০২৬",file:""},
  {id:12,title:"থাম্বনেইল ডিজাইন",cat:"অন্যান্য",icon:"🎬",c1:"#be123c",c2:"#881337",views:721,downloads:342,size:"১.৭ MB",date:"১৯ ডিসেম্বর ২০২৬",file:""}
];

let FILES = [...SAMPLES];
const PAGE_SIZE = 12;
let activeCat = "all";
let query = "";
let page = 1;
let onlyBookmarks = false;
let bookmarks = new Set(JSON.parse(localStorage.getItem("plp-bookmarks") || "[]"));

const $ = (s) => document.querySelector(s);
const grid = $("#grid"), empty = $("#empty"), pagination = $("#pagination");

/* Hero নামের প্রতিটি অক্ষরে ওয়েভ অ্যানিমেশন */
const nameEl = $("#gradientName");
nameEl.innerHTML = [...nameEl.textContent].map((ch, i) =>
  `<span style="--i:${i}">${ch === " " ? "&nbsp;" : ch}</span>`).join("");

function artHTML(f, big = false) {
  const dur = 5.5 + (String(f.id).length % 5);            // প্রতিটি কার্ডে আলাদা টাইমিং
  const shine = 3.6 + (String(f.id).length % 4) * 0.9;
  const bubbles = [18, 46, 74].map((left, i) =>
    `<span class="bubble" style="left:${left}%;bottom:8%;width:${9 + i * 5}px;height:${9 + i * 5}px;animation-delay:${-i * 1.7}s"></span>`).join("");
  const seed = String(f.id).split("").reduce((a,c)=>a+c.charCodeAt(0),0);
  if (f.preview) return `<div class="art has-img" style="--c1:#0066d6;--c2:#7c3aed;--dur:${dur}s;--shine:${shine}s;--d:${(seed % 6) * 0.14}s">
    <img class="art-img" src="${f.preview}" alt="${f.title}" loading="lazy">${bubbles}<span class="shine"></span>
    <div class="art-title">${f.title}</div></div>`;
  return `<div class="art" style="--c1:${f.c1};--c2:${f.c2};--dur:${dur}s;--shine:${shine}s;--d:${(seed % 6) * 0.14}s">
    ${bubbles}<span class="shine"></span>
    <div class="art-icon">${f.icon}</div>
    <div class="art-title">${f.title}</div>
    <div class="art-lines"><i></i><i></i><i></i></div>
    ${big ? "" : ""}
  </div>`;
}

function filtered() {
  return FILES.filter(f =>
    (activeCat === "all" || f.cat === activeCat) &&
    (!onlyBookmarks || bookmarks.has(String(f.id))) &&
    (f.title + " " + f.cat).toLowerCase().includes(query.toLowerCase()));
}

function render() {
  const list = filtered();
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (page > pages) page = pages;
  const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  $("#libraryTitle").textContent = onlyBookmarks ? "বুকমার্ক করা ফাইল"
    : activeCat === "all" ? "সব PLP ফাইল" : activeCat + " PLP";
  $("#resultCount").textContent = list.length + "টি ফাইল";

  grid.innerHTML = slice.map((f, i) => `
    <article class="card" tabindex="0" data-id="${f.id}" style="--d:${i * 0.08}s" aria-label="${f.title}">
      ${artHTML(f)}
      <div class="pills" style="--d:${(i % 5) * 0.2}s">
        <span class="pill">PLP</span>
        <span class="pill">👁 ${f.views}</span>
        ${f.sample ? '<span class="pill sample">নমুনা</span>' : ""}
      </div>
      <button class="bookmark ${bookmarks.has(String(f.id)) ? "saved" : ""}" data-bookmark="${f.id}"
        aria-label="বুকমার্ক করুন">${bookmarks.has(String(f.id)) ? "🔖" : "🏷️"}</button>
      <div class="card-meta"><strong>${f.title}</strong>
      <small>${f.cat} • ${f.date} • ⬇ ${f.downloads}</small></div>
    </article>`).join("");

  empty.hidden = list.length > 0;

  pagination.innerHTML = pages > 1
    ? `<button ${page === 1 ? "disabled" : ""} data-page="${page - 1}">‹ আগের</button>` +
      Array.from({length: pages}, (_, i) =>
        `<button class="${i + 1 === page ? "current" : ""}" data-page="${i + 1}">${i + 1}</button>`).join("") +
      `<button ${page === pages ? "disabled" : ""} data-page="${page + 1}">পরের ›</button>`
    : "";
}

function setCategory(cat) {
  activeCat = cat; onlyBookmarks = false; page = 1;
  document.querySelectorAll(".chip").forEach(c =>
    c.classList.toggle("active", c.dataset.cat === cat));
  render();
}

document.querySelectorAll(".chip").forEach(c =>
  c.addEventListener("click", () => setCategory(c.dataset.cat)));

document.querySelectorAll("[data-cat]").forEach(el => {
  if (el.classList.contains("chip")) return;
  el.addEventListener("click", () => { setCategory(el.dataset.cat); closeDrawer(); });
});

$("#searchInput").addEventListener("input", (e) => {
  query = e.target.value.trim(); page = 1; render();
});
$("#searchClear").addEventListener("click", () => {
  $("#searchInput").value = ""; query = ""; page = 1; render();
});
$("#searchBtn").addEventListener("click", () => {
  $("#searchInput").scrollIntoView({behavior: "smooth", block: "center"});
  setTimeout(() => $("#searchInput").focus(), 450);
});

function showBookmarks() {
  onlyBookmarks = true; page = 1; render();
  $("#library").scrollIntoView({behavior: "smooth"});
  if (!bookmarks.size) toast("এখনো কোনো ফাইল বুকমার্ক করা হয়নি");
}
$("#bookmarkBtn").addEventListener("click", showBookmarks);
$("#drawerBookmarks").addEventListener("click", (e) => { e.preventDefault(); closeDrawer(); showBookmarks(); });

grid.addEventListener("click", (e) => {
  const bm = e.target.closest("[data-bookmark]");
  if (bm) {
    e.stopPropagation();
    const id = bm.dataset.bookmark;
    bookmarks.has(id) ? bookmarks.delete(id) : bookmarks.add(id);
    localStorage.setItem("plp-bookmarks", JSON.stringify([...bookmarks]));
    toast(bookmarks.has(id) ? "বুকমার্ক করা হয়েছে 🔖" : "বুকমার্ক সরানো হয়েছে");
    render(); return;
  }
  const card = e.target.closest(".card");
  if (card) openModal(FILES.find(f => String(f.id) === card.dataset.id));
});
grid.addEventListener("keydown", (e) => {
  if (e.key === "Enter") e.target.closest(".card")?.click();
});
pagination.addEventListener("click", (e) => {
  const b = e.target.closest("[data-page]");
  if (!b || b.disabled) return;
  page = Number(b.dataset.page); render();
  $("#library").scrollIntoView({behavior: "smooth"});
});

/* Drawer */
const drawer = $("#drawer"), overlay = $("#drawerOverlay");
function openDrawer() { drawer.classList.add("open"); overlay.classList.add("open"); }
function closeDrawer() { drawer.classList.remove("open"); overlay.classList.remove("open"); }
$("#drawerBtn").addEventListener("click", openDrawer);
$("#drawerClose").addEventListener("click", closeDrawer);
overlay.addEventListener("click", closeDrawer);

/* Dark mode */
function setTheme(dark) {
  document.body.classList.toggle("dark", dark);
  $("#themeBtn").innerHTML = dark ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';
  localStorage.setItem("plp-theme", dark ? "dark" : "light");
}
setTheme(localStorage.getItem("plp-theme") === "dark");
const toggleTheme = () => setTheme(!document.body.classList.contains("dark"));
$("#themeBtn").addEventListener("click", toggleTheme);

/* Bottom nav */
document.querySelectorAll(".bottom-nav button").forEach(b =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".bottom-nav button").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    const nav = b.dataset.nav;
    if (nav === "home") window.scrollTo({top: 0, behavior: "smooth"});
    if (nav === "search") $("#searchBtn").click();
    if (nav === "menu") openDrawer();
    if (nav === "mode") toggleTheme();
    if (nav === "top") window.scrollTo({top: 0, behavior: "smooth"});
  }));

/* Detail modal */
let current = null;
function openModal(f) {
  if (!f) return;
  current = f;
  $("#modalArt").innerHTML = artHTML(f, true);
  $("#modalTitle").textContent = f.title;
  const meta = [
    ["📁", "ফরম্যাট", "PLP (PixelLab)"],
    ["🗂️", "ক্যাটাগরি", f.cat],
    ["💾", "ফাইল সাইজ", f.size],
    ["📅", "তারিখ", f.date],
    ["👁️", "ভিউ", f.views],
    ["⬇️", "ডাউনলোড", f.downloads]
  ];
  $("#modalMeta").innerHTML = meta.map(([icon, label, value], i) =>
    `<div class="meta" style="animation-delay:${i * 0.07}s">
       <span class="meta-icon">${icon}</span>
       <span><small>${label}</small><b>${value}</b></span>
     </div>`).join("");
  $("#sampleNote").textContent = f.file ? "" : "এটি নমুনা কার্ড — আসল PLP ফাইল যোগ হলে এখান থেকে ডাউনলোড হবে।";
  $("#modalOverlay").hidden = false;
  document.body.style.overflow = "hidden";
}
function closeModal() {
  $("#modalOverlay").hidden = true;
  document.body.style.overflow = "";
}
$("#modalClose").addEventListener("click", closeModal);
$("#modalOverlay").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeModal(); closeDrawer(); }
});
$("#downloadBtn").addEventListener("click", () => {
  if (!current) return;
  if (current.file) {
    const a = document.createElement("a");
    a.href = current.file; a.download = ""; a.click();
    toast("ডাউনলোড শুরু হয়েছে ⬇️");
  } else {
    toast("নমুনা বলে ডাউনলোড হবে না — আসল ফাইল যোগ করুন");
  }
});

/* Toast */
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

$("#year").textContent = new Date().getFullYear();
render();

SAMPLES.forEach(f => f.sample = true);
function applySettings(s) {
  if (!s) return;
  if (s.siteName) document.querySelector(".brand-name").textContent = s.siteName;
  if (s.heroTitle) {
    const el = $("#gradientName");
    el.innerHTML = [...s.heroTitle].map((ch,i)=>`<span style="--i:${i}">${ch===" "?"&nbsp;":ch}</span>`).join("");
  }
  if (s.heroText) document.querySelector(".hero p").textContent = s.heroText;
  if (s.footerText) $("#copyright").textContent = "© " + new Date().getFullYear() + " " + s.footerText;
  const links = [];
  if (s.whatsapp) links.push(`<a href="https://wa.me/88${s.whatsapp.replace(/\D/g,"")}" target="_blank" rel="noopener">WhatsApp</a>`);
  if (s.email) links.push(`<a href="mailto:${s.email}">ইমেইল করুন</a>`);
  $("#contactLinks").innerHTML = links.join("");
}
fetch("/api/posts").then(r => r.ok ? r.json() : null).then(d => {
  if (!d) return;
  applySettings(d.settings);
  if (Array.isArray(d.posts) && d.posts.length) {
    const real = d.posts.map(p => ({...p, icon:"📁", c1:"#0066d6", c2:"#7c3aed",
      file:p.download, size:p.size ? (p.size/1048576).toFixed(1)+" MB" : "—"}));
    FILES = [...real, ...SAMPLES];
    render();
  }
}).catch(() => {});
