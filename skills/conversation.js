// skills/conversation.js
import {
  addMemory,
  recallMemory,
  forgetMemory,
  clearAll,
  listMemories,
} from "./memory.js";

export default {
  name: "conversation",
  match: (txt) => {
    if (!txt) return 0;
    txt = txt.toLowerCase().trim();
    
    const greetings = /\b(hi|hello|hey|hey aura|good morning|good evening|good night)\b/;
    const farewell = /\b(bye|goodbye|see you|later)\b/;
    const howare = /\b(how are you|how's it going|how are you doing)\b/;
    
    if (howare.test(txt)) return 0.95;
    if (greetings.test(txt)) return 0.9;
    if (farewell.test(txt)) return 0.6;
    
    return 0;
  },
  run: async (txt) => {
    const t = txt.toLowerCase();
    
    if (/\bhow are you\b/.test(t) || /\bhow's it going\b/.test(t)) {
      return "I'm AURA — feeling helpful! 😊 How can I support your creativity today?";
    }
    
    if (/\b(hi|hello|hey)\b/.test(t)) {
      return "Hey! I'm AURA — your friendly AI companion. Ask me anything, or say 'help' for examples.";
    }
    
    if (/\b(bye|goodbye|see you|later)\b/.test(t)) {
      return "See you soon! If you need me, say 'hey aura' or open the app. 👋";
    }
    
    return "I'm here — tell me what you want to do. You can say: 'note', 'remind me', 'search', or 'time'.";
  }
};
