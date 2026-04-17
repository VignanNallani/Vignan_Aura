// skills/engine.js
import fs from "fs";
import path from "path";
import url from "url";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const SKILLS_DIR = path.join(__dirname);

export async function instantiateSkills() {
  const files = fs.readdirSync(SKILLS_DIR).filter((f) =>
    f.endsWith(".js") && f !== "engine.js"
  );

  const modules = [];
  for (const file of files) {
    try {
      const fileUrl = path.join(SKILLS_DIR, file);
      // dynamic import needs file:// URL
      const mod = await import(url.pathToFileURL(fileUrl).href);
      if (mod?.default && typeof mod.default.match === "function" && typeof mod.default.run === "function") {
        modules.push(mod.default);
      } else {
        console.warn(`Skill ${file} ignored (missing default export match/run).`);
      }
    } catch (err) {
      console.error(`Failed to import skill ${file}:`, err);
    }
  }

  return modules;
}

export function chooseSkill(message, skills) {
  if (!message || !skills || !skills.length) return null;
  const text = message.toLowerCase();

  // Score each skill. skill.match can return boolean or numeric score
  const scored = skills.map((s) => {
    try {
      const out = s.match(text);
      const score = typeof out === "number" ? out : (out ? 1 : 0);
      return { skill: s, score };
    } catch (err) {
      return { skill: s, score: 0 };
    }
  });

  scored.sort((a, b) => b.score - a.score);
  if (scored.length === 0 || scored[0].score <= 0) return null;
  return scored[0].skill;
}
