// Reads .env and generates gitignored public/firebase-config.js for Firebase Hosting.
// Zero dependencies — uses only Node built-in modules.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env");
const outPath = resolve(process.cwd(), "public/firebase-config.js");

if (!existsSync(envPath)) {
  console.error("Missing .env file. Copy .env.example to .env and fill in your Firebase values.");
  process.exit(1);
}

const env = {};
for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith("#")) continue;
  const idx = line.indexOf("=");
  if (idx === -1) continue;
  const key = line.slice(0, idx).trim();
  const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
  env[key] = val;
}

const required = [
  "FIREBASE_API_KEY",
  "FIREBASE_AUTH_DOMAIN",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_STORAGE_BUCKET",
  "FIREBASE_MESSAGING_SENDER_ID",
  "FIREBASE_APP_ID",
];
const missing = required.filter((k) => !env[k]);
if (missing.length) {
  console.error("Missing required keys in .env:", missing.join(", "));
  process.exit(1);
}

const config = {
  apiKey: env.FIREBASE_API_KEY,
  authDomain: env.FIREBASE_AUTH_DOMAIN,
  projectId: env.FIREBASE_PROJECT_ID,
  storageBucket: env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID,
  appId: env.FIREBASE_APP_ID,
  ...(env.FIREBASE_MEASUREMENT_ID ? { measurementId: env.FIREBASE_MEASUREMENT_ID } : {}),
};

const content = `// AUTO-GENERATED from .env by scripts/generate-firebase-config.mjs — DO NOT COMMIT
export const firebaseConfig = ${JSON.stringify(config, null, 2)};
`;

writeFileSync(outPath, content, "utf8");
console.log("Generated public/firebase-config.js from .env");
