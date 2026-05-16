#!/usr/bin/env node
/**
 * Reads .env and writes public/config.js for static hosting.
 * Run: npm run build:config
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const ENV_PATH = path.join(ROOT, ".env");
const OUT_PATH = path.join(ROOT, "public", "config.js");

function parseEnvFile(content) {
  const env = {};
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function loadEnv() {
  if (fs.existsSync(ENV_PATH)) {
    return parseEnvFile(fs.readFileSync(ENV_PATH, "utf8"));
  }
  return {};
}

function encodeEmail(email) {
  const at = email.indexOf("@");
  if (at < 1) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!domain) return null;
  return {
    l: [...local].map((c) => c.charCodeAt(0)),
    d: [...domain].map((c) => c.charCodeAt(0)),
  };
}

function parseBool(value, defaultValue) {
  if (value === undefined || value === "") return defaultValue;
  const v = String(value).toLowerCase().trim();
  return v === "1" || v === "true" || v === "yes";
}

const env = { ...process.env, ...loadEnv() };

const VALID_MODES = new Set(["maintenance", "underdevelopment"]);
let mode = (env.SITE_MODE || "underdevelopment").toLowerCase().trim();
if (!VALID_MODES.has(mode)) {
  console.warn(`Invalid SITE_MODE "${mode}", defaulting to underdevelopment`);
  mode = "underdevelopment";
}

let comebackAt = (env.COMEBACK_AT || "").trim() || null;
if (comebackAt) {
  const parsed = Date.parse(comebackAt);
  if (Number.isNaN(parsed)) {
    console.warn(`Invalid COMEBACK_AT "${comebackAt}", ignoring countdown`);
    comebackAt = null;
  } else {
    comebackAt = new Date(parsed).toISOString();
  }
}

const companyName = (env.COMPANY_NAME || "Your Company").trim();
const websiteUrl = (env.WEBSITE_URL || "").trim() || null;
const logoUrl = (env.LOGO_URL || "").trim() || null;
const contactEmailRaw = (env.CONTACT_EMAIL || "").trim();
const contactEmail = contactEmailRaw ? encodeEmail(contactEmailRaw) : null;

if (contactEmailRaw && !contactEmail) {
  console.warn(`Invalid CONTACT_EMAIL "${contactEmailRaw}", ignoring`);
}

const poweredBy = parseBool(env.SHOW_POWERED_BY, true);

const config = {
  mode,
  comebackAt,
  companyName,
  websiteUrl,
  logoUrl,
  contactEmail,
  poweredBy,
};

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(
  OUT_PATH,
  `/* Auto-generated — do not edit. Run: npm run build:config */\nwindow.SITE_CONFIG = ${JSON.stringify(config, null, 2)};\n`,
  "utf8"
);

console.log("Wrote public/config.js:", {
  ...config,
  contactEmail: contactEmail ? "(encoded)" : null,
});
