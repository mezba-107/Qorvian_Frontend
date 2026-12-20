// Shared helpers for the SEO serverless functions (Vercel).
// Env vars (optional): QV_SITE_URL, QV_API  -> otherwise the defaults below are used.
const SITE = String(process.env.QV_SITE_URL || "https://qorviantech.vercel.app").replace(/\/$/, "");
const API = String(process.env.QV_API || "https://qorvian-backend.onrender.com/api").replace(/\/$/, "");

async function getJson(path, ms = 4000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(`${API}${path}`, { signal: ctrl.signal, headers: { accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

const escXml = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const escAttr = escXml;

module.exports = { SITE, API, getJson, escXml, escAttr };
