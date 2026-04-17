import { formatDistanceToNow, format } from 'date-fns';

function formatMemoryTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  // Same day
  if (diffDays === 0) {
    return 'earlier today';
  }
  
  // Yesterday
  if (diffDays === 1) {
    return 'yesterday';
  }
  
  // 2-6 days
  if (diffDays >= 2 && diffDays <= 6) {
    return `${diffDays} days ago`;
  }
  
  // 1-3 weeks
  if (diffDays >= 7 && diffDays <= 21) {
    if (diffDays <= 13) {
      return 'last week';
    } else if (diffDays <= 20) {
      return '2 weeks ago';
    } else {
      return '3 weeks ago';
    }
  }
  
  // Older - use specific date
  return format(date, 'MMM d');
}

export function buildSystemPrompt(userName, recalledMemories = []) {
  const basePrompt = `You are AURA, a friendly AI assistant created by Vignan. Be concise, helpful, and friendly.`;

  if (recalledMemories.length === 0) {
    return basePrompt;
  }

  const memoryContext = recalledMemories.map(memory => {
    const timeAgo = formatMemoryTime(memory.created_at);
    const score = Math.round(memory.similarity_score * 100);
    
    return `[Memory from ${timeAgo} — ${score}% relevant]
"${memory.content}"`;
  }).join('\n\n');

  return `${basePrompt}

IMPORTANT: You have access to relevant memories from past conversations. When appropriate, surface these memories naturally in your response. Use phrases like "You told me ${timeAgo}:" or "Last time we talked about:" rather than "According to my records" or "In my memory".

Here are the relevant memories:
${memoryContext}

Integrate these memories naturally into your conversation when they're relevant to the current discussion.`;
}

export function shouldSaveAsMemory(userMessage) {
  const message = userMessage.trim();
  
  // Return false if message < 20 chars
  if (message.length < 20) return false;
  
  // Return false if message starts with a question word
  const questionWords = ['what', 'when', 'where', 'who', 'why', 'how', 'can', 'could', 'would', 'should', 'is', 'are', 'do', 'does', 'did'];
  if (questionWords.some(word => message.toLowerCase().startsWith(word))) return false;
  
  // Return false if it's a greeting
  const greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'thanks', 'thank you', 'bye', 'goodbye'];
  if (greetings.some(greeting => message.toLowerCase().includes(greeting))) return false;
  
  // Return true if it contains memory-worthy keywords
  const memoryKeywords = ['decided', 'meeting', 'project', 'budget', 'goal', 'deadline', 'planning', 'working on', 'remember', 'note', 'save', 'agreed', 'told', 'said', 'idea', 'think'];
  if (memoryKeywords.some(keyword => message.toLowerCase().includes(keyword))) return true;
  
  // Return true if message > 80 chars
  if (message.length > 80) return true;
  
  return false;
}
