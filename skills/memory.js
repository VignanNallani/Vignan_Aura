// skills/memory.js
import fs from "fs";
import path from "path";

const memoryFile = path.join(process.cwd(), "data", "memory.json");

function load() {
  try {
    return JSON.parse(fs.readFileSync(memoryFile, "utf8"));
  } catch {
    return [];
  }
}

function save(list) {
  fs.writeFileSync(memoryFile, JSON.stringify(list, null, 2));
}

const CATEGORIES = [
  { key: "color", terms: ["color", "colour"] },
  { key: "sport", terms: ["sport", "game"] },
  { key: "food", terms: ["food", "dish", "eat"] },
  { key: "movie", terms: ["movie", "film"] },
  { key: "song", terms: ["song", "music"] },
  { key: "place", terms: ["place", "city", "country", "location"] },
  { key: "hobby", terms: ["hobby"] },
];

function detectCategory(text) {
  text = text.toLowerCase();
  for (const cat of CATEGORIES) {
    for (const t of cat.terms) {
      if (text.includes(t)) return cat.key;
    }
  }
  return "general";
}

export function addMemory(textRaw) {
  const text = textRaw.toLowerCase();
  const category = detectCategory(text);
  let list = load();

  // overwrite category
  list = list.filter((m) => m.category !== category);

  const newEntry = {
    id: Date.now(),
    text,
    category,
    created: new Date().toISOString(),
  };

  list.push(newEntry);
  save(list);
  return newEntry;
}

export function recallMemory(query) {
  const q = query.toLowerCase();
  const list = load();

  // 1) match by category
  for (const m of list) {
    if (q.includes(m.category)) return m.text.replace("my ", "your ");
  }

  // 2) fuzzy match
  for (const m of list) {
    const words = m.text.split(" ");
    for (const w of words) {
      if (w.length > 3 && q.includes(w)) {
        return m.text.replace("my ", "your ");
      }
    }
  }

  return null;
}

export function forgetMemory(q) {
  q = q.toLowerCase();
  const before = load();
  const after = before.filter(
    (m) => !m.text.includes(q) && !m.category.includes(q)
  );

  save(after);
  return after.length !== before.length;
}

export function listMemories() {
  const list = load();
  if (list.length === 0) return "Nothing yet.";
  return list.map((m, i) => `${i + 1}. (${m.category}) ${m.text}`).join("\n");
}

export function clearAll() {
  save([]);
}

export default {
  name: "memory",
  match: (txt) => {
    if (!txt) return 0;
    txt = txt.toLowerCase();
    
    if (txt.startsWith("remember")) return 1;
    if (txt.startsWith("what is my") || txt.startsWith("whats my")) return 0.9;
    if (txt.includes("my favourite") || txt.includes("my favorite")) return 0.8;
    if (txt.startsWith("forget")) return 0.95;
    if (txt.includes("what do you remember") || txt.includes("show my memories")) return 0.7;
    if (txt.includes("clear all memories") || txt.includes("wipe memory")) return 0.6;
    
    return 0;
  },
  run: async (txt) => {
    txt = txt.trim();
    
    // ADD MEMORY
    if (txt.startsWith("remember")) {
      const content = txt.replace("remember", "").trim();
      if (!content) return "Tell me what you want me to remember.";

      const memory = addMemory(content);
      return `🧠 I'll remember that: "${content}" (category: ${memory.category})`;
    }

    // RECALL MEMORY
    if (txt.startsWith("what is my") || txt.startsWith("whats my") || 
        txt.includes("my favourite") || txt.includes("my favorite")) {
      const recalled = recallMemory(txt);
      if (recalled) return `🧠 You told me: **${recalled}**`;
      return "I don't know that yet — want me to remember it?";
    }

    // FORGET MEMORY
    if (txt.startsWith("forget")) {
      const target = txt.replace("forget", "").trim();
      const success = forgetMemory(target);
      return success 
        ? `🗑️ I forgot everything related to "${target}".`
        : `I couldn't find anything related to "${target}".`;
    }

    // LIST MEMORIES
    if (txt.includes("what do you remember") || txt.includes("show my memories")) {
      return `🧠 Here's everything I remember:\n\n${listMemories()}`;
    }

    // CLEAR ALL MEMORIES
    if (txt.includes("clear all memories") || txt.includes("wipe memory")) {
      clearAll();
      return "🧨 All memories erased.";
    }

    return 'Memory help: "remember <fact>", "what is my <topic>", "forget <topic>", or "show my memories".';
  },
};
