// skills/notes.js
import fs from "fs";
import path from "path";

const FILE = path.join(process.cwd(), "data", "notes.json");

function ensureFile() {
  const dir = path.dirname(FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, "[]", "utf8");
}

function readNotes() {
  ensureFile();
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeNotes(notes) {
  fs.writeFileSync(FILE, JSON.stringify(notes, null, 2), "utf8");
}

export default {
  name: "notes",

  match: (txt) => {
    if (!txt) return 0;
    txt = txt.toLowerCase().trim();

    if (txt.startsWith("note ") || txt.startsWith("save note ")) return 1;
    if (txt === "list notes" || txt === "show notes" || txt === "my notes") return 0.9;
    if (/^(delete note|remove note)\s+\d+/.test(txt)) return 0.95;

    return 0;
  },

  run: async (txt) => {
    ensureFile();
    const notes = readNotes();
    txt = txt.trim();

    // ADD NOTE
    const addMatch = txt.match(/^(?:note|save note)\s+(.+)/i);
    if (addMatch && addMatch[1]) {
      const content = addMatch[1].trim();
      const item = {
        id: Date.now(),
        content,
        createdAt: new Date().toISOString(),
      };
      notes.push(item);
      writeNotes(notes);
      return `📝 Note saved: "${content}" (id: ${item.id})`;
    }

    // LIST NOTES
    if (/^(list notes|show notes|my notes)$/i.test(txt)) {
      if (notes.length === 0)
        return "You have no notes yet. Add one using: note <your text>";

      const out = notes
        .slice(-50)
        .reverse()
        .map((n) => {
          let dateStr = "Invalid Date";
          try {
            dateStr = new Date(n.createdAt).toLocaleString();
          } catch {}
          return `• [${n.id}] ${n.content} (${dateStr})`;
        })
        .join("\n");

      return `Here are your recent notes:\n${out}`;
    }

    // DELETE NOTE
    const delMatch = txt.match(/^(?:delete note|remove note)\s+(\d+)/i);
    if (delMatch && delMatch[1]) {
      const id = Number(delMatch[1]);
      const idx = notes.findIndex((n) => n.id === id);

      if (idx === -1) return `No note found with id ${id}.`;

      const removed = notes.splice(idx, 1)[0];
      writeNotes(notes);

      return `🗑️ Deleted note: "${removed.content}"`;
    }

    return `Notes help:\n- note <text>\n- list notes\n- delete note <id>`;
  },
};
