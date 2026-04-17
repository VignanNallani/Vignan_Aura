// lib/prefsManager.js
import fs from "fs";
import path from "path";

const FILE = path.join(process.cwd(), "data", "user_prefs.json");

function ensure() {
  const dir = path.dirname(FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify({ username: "User", theme: "futuristic-dark", voice: { enabled: true } }, null, 2));
}

export function readPrefs() {
  ensure();
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return { username: "User", theme: "futuristic-dark", voice: { enabled: true } };
  }
}

export function writePrefs(p) {
  ensure();
  fs.writeFileSync(FILE, JSON.stringify(p, null, 2), "utf8");
}
