import { getStore } from "@netlify/blobs";

const MAX_FILE = 50 * 1024 * 1024;
const DEFAULT_CATS = ["সংবাদ","ইসলামিক","ব্যবসা","জন্মদিন","অন্যান্য"];
const DEFAULT_SETTINGS = {
  siteName: "MD ABU TAHER SUMON",
  heroTitle: "Sumon Graphics",
  heroText: "সুন্দর PixelLab PLP পোস্টার ডিজাইন খুঁজুন, প্রিভিউ দেখুন আর সহজে ডাউনলোড করুন — প্রিমিয়াম ডিজাইন, নিয়মিত আপডেট।",
  whatsapp: "",
  email: "",
  footerText: "MD ABU TAHER SUMON — সর্বস্বত্ব সংরক্ষিত"
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
function authed(req) {
  const pin = process.env.ADMIN_PIN || "";
  const given = req.headers.get("x-admin-pin") || "";
  if (!pin || given.length !== pin.length) return false;
  let diff = 0;
  for (let i = 0; i < pin.length; i++) diff |= pin.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}
async function load(store) {
  const data = await store.get("index", { type: "json" }).catch(() => null);
  return {
    posts: Array.isArray(data?.posts) ? data.posts : [],
    categories: Array.isArray(data?.categories) && data.categories.length ? data.categories : [...DEFAULT_CATS],
    settings: { ...DEFAULT_SETTINGS, ...(data?.settings || {}) }
  };
}
const save = (store, data) => store.setJSON("index", data);
const publicPost = (p) => ({
  id: p.id, title: p.title, cat: p.cat, fileName: p.fileName, size: p.size,
  date: p.date, views: p.views || 0, downloads: p.downloads || 0,
  preview: p.hasPreview ? `/api/posts?preview=${encodeURIComponent(p.id)}` : "",
  download: p.fileUrl || `/api/posts?download=${encodeURIComponent(p.id)}`
});
function b64ToBytes(b64) {
  const bin = atob(String(b64 || "").replace(/^data:[^,]+,/, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
const clean = (v, max = 200) => String(v || "").trim().slice(0, max);

export default async (req) => {
  const store = getStore("plp-posts");
  const url = new URL(req.url);
  const data = await load(store);

  if (req.method === "GET") {
    const downloadId = url.searchParams.get("download");
    const previewId = url.searchParams.get("preview");
    if (downloadId || previewId) {
      const id = downloadId || previewId;
      const post = data.posts.find(p => p.id === id);
      if (!post) return json({ error: "ফাইল পাওয়া যায়নি" }, 404);
      const blob = await store.get(downloadId ? `file:${id}` : `preview:${id}`, { type: "arrayBuffer" });
      if (!blob) return json({ error: "ফাইল পাওয়া যায়নি" }, 404);
      if (downloadId) { post.downloads = (post.downloads || 0) + 1; await save(store, data); }
      return new Response(blob, { headers: {
        "content-type": downloadId ? "application/octet-stream" : (post.previewType || "image/jpeg"),
        "content-disposition": downloadId ? `attachment; filename="${encodeURIComponent(post.fileName || "file.plp")}"` : "inline",
        "cache-control": "public, max-age=3600"
      }});
    }
    if (url.searchParams.get("admin")) {
      if (!authed(req)) return json({ error: "PIN ভুল" }, 401);
      return json({ ok: true, posts: data.posts.map(publicPost), categories: data.categories, settings: data.settings });
    }
    return json({ posts: data.posts.map(publicPost), categories: data.categories, settings: data.settings });
  }

  if (!authed(req)) return json({ error: "PIN ভুল" }, 401);

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id");
    const i = data.posts.findIndex(p => p.id === id);
    if (i < 0) return json({ error: "পোস্ট পাওয়া যায়নি" }, 404);
    data.posts.splice(i, 1);
    await Promise.allSettled([store.delete(`file:${id}`), store.delete(`preview:${id}`)]);
    await save(store, data);
    return json({ ok: true });
  }

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: "ভুল ডেটা" }, 400); }
  const action = body.action || "create";

  if (action === "verify") return json({ ok: true });

  if (action === "upload-chunk") {
    const uploadId = clean(body.uploadId, 60).replace(/[^a-zA-Z0-9_-]/g, "");
    const index = Number(body.index), total = Number(body.total);
    if (!uploadId || !Number.isInteger(index) || !Number.isInteger(total) || total < 1 || total > 40 || index < 0 || index >= total)
      return json({ error: "ভুল আপলোড" }, 400);
    let bytes;
    try { bytes = b64ToBytes(body.data); } catch { return json({ error: "ফাইল পড়া যায়নি" }, 400); }
    if (bytes.length > 3 * 1024 * 1024) return json({ error: "অংশটা বেশি বড়" }, 413);
    await store.set(`chunk:${uploadId}:${index}`, bytes);
    return json({ ok: true, index });
  }

  if (action === "settings") {
    const s = body.settings || {};
    data.settings = {
      siteName: clean(s.siteName) || DEFAULT_SETTINGS.siteName,
      heroTitle: clean(s.heroTitle) || DEFAULT_SETTINGS.heroTitle,
      heroText: clean(s.heroText, 500) || DEFAULT_SETTINGS.heroText,
      whatsapp: clean(s.whatsapp, 30), email: clean(s.email, 100),
      footerText: clean(s.footerText, 200) || DEFAULT_SETTINGS.footerText
    };
    await save(store, data);
    return json({ ok: true, settings: data.settings });
  }

  if (action === "category-add") {
    const name = clean(body.name, 50);
    if (!name) return json({ error: "ক্যাটাগরির নাম দিন" }, 400);
    if (!data.categories.includes(name)) data.categories.push(name);
    await save(store, data);
    return json({ ok: true, categories: data.categories });
  }
  if (action === "category-rename") {
    const from = clean(body.from, 50), to = clean(body.to, 50);
    if (!from || !to) return json({ error: "নাম দিন" }, 400);
    data.categories = data.categories.map(c => c === from ? to : c);
    data.posts.forEach(p => { if (p.cat === from) p.cat = to; });
    await save(store, data);
    return json({ ok: true, categories: data.categories });
  }
  if (action === "category-delete") {
    const name = clean(body.name, 50);
    data.categories = data.categories.filter(c => c !== name);
    if (!data.categories.length) data.categories = [...DEFAULT_CATS];
    data.posts.forEach(p => { if (p.cat === name) p.cat = data.categories[0]; });
    await save(store, data);
    return json({ ok: true, categories: data.categories });
  }

  if (action === "create" || action === "update") {
    const title = clean(body.title), cat = clean(body.cat, 50) || data.categories[0];
    if (!title) return json({ error: "শিরোনাম দিন" }, 400);
    let post = action === "update" ? data.posts.find(p => p.id === body.id) : null;
    if (action === "update" && !post) return json({ error: "পোস্ট পাওয়া যায়নি" }, 404);
    if (!post) {
      post = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        views: 0, downloads: 0, date: new Date().toISOString().slice(0, 10), size: 0, hasPreview: false };
      data.posts.unshift(post);
    }
    post.title = title; post.cat = cat;
    if (body.uploadId) {
      const uploadId = clean(body.uploadId, 60).replace(/[^a-zA-Z0-9_-]/g, "");
      const total = Number(body.totalChunks);
      if (!uploadId || !Number.isInteger(total) || total < 1 || total > 40) return json({ error: "ভুল আপলোড" }, 400);
      const parts = [];
      let size = 0;
      for (let i = 0; i < total; i++) {
        const part = await store.get(`chunk:${uploadId}:${i}`, { type: "arrayBuffer" });
        if (!part) return json({ error: "আপলোড অসম্পূর্ণ, আবার চেষ্টা করুন" }, 400);
        parts.push(new Uint8Array(part)); size += part.byteLength;
      }
      if (size > MAX_FILE) return json({ error: "ফাইল ৫০ MB-এর বেশি" }, 413);
      const bytes = new Uint8Array(size);
      let off = 0;
      for (const part of parts) { bytes.set(part, off); off += part.length; }
      await store.set(`file:${post.id}`, bytes);
      await Promise.allSettled(parts.map((_, i) => store.delete(`chunk:${uploadId}:${i}`)));
      post.fileName = clean(body.fileName, 120) || "file.plp";
      post.size = size;
      delete post.fileUrl;
    } else if (body.fileBase64) {
      let bytes;
      try { bytes = b64ToBytes(body.fileBase64); } catch { return json({ error: "ফাইল পড়া যায়নি" }, 400); }
      if (bytes.length > MAX_FILE) return json({ error: "ফাইল ৫০ MB-এর বেশি" }, 413);
      await store.set(`file:${post.id}`, bytes);
      post.fileName = clean(body.fileName, 120) || "file.plp";
      post.size = bytes.length;
    } else if (body.fileUrl) {
      post.fileUrl = clean(body.fileUrl, 500);
      post.fileName = clean(body.fileName, 120) || "file.plp";
      post.size = Number(body.size) || 0;
    } else if (action === "create") {
      return json({ error: "PLP ফাইল দিন" }, 400);
    }
    if (body.previewBase64) {
      let bytes;
      try { bytes = b64ToBytes(body.previewBase64); } catch { bytes = null; }
      if (bytes && bytes.length <= 2 * 1024 * 1024) {
        await store.set(`preview:${post.id}`, bytes);
        post.hasPreview = true;
        post.previewType = clean(body.previewType, 50) || "image/jpeg";
      }
    }
    if (!data.categories.includes(cat)) data.categories.push(cat);
    await save(store, data);
    return json({ ok: true, post: publicPost(post) });
  }

  return json({ error: "অজানা কাজ" }, 400);
};
