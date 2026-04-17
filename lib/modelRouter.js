// lib/modelRouter.js — NEW FILE
// Routes queries to the right model based on complexity

import { nvidiaClient, MODELS } from './aiProviders.js';

// Simple query detector — these go to the fast cheap model
function isSimpleQuery(message) {
  const msg = message.toLowerCase().trim();
  if (msg.length < 30) return true;
  const simplePatterns = [
    /^(yes|no|ok|okay|sure|thanks|thank you|got it|cool)/,
    /^what (time|day|date)/,
    /^(hi|hello|hey)/,
    /^remind me/
  ];
  return simplePatterns.some(p => p.test(msg));
}

// Main router — called from the chat endpoint
export async function routeAndComplete(messages, recalledMemories = []) {
  const lastUserMsg = messages.findLast(m => m.role === 'user')?.content || '';
  const hasRecall = recalledMemories.length > 0;

  // Simple queries with no memory recall → fast cheap model
  if (isSimpleQuery(lastUserMsg) && !hasRecall) {
    return callModel(MODELS.fast, messages, 150);
  }

  // Everything else — proactive recall, complex questions → Llama 70B
  return callModel(MODELS.chat, messages, 400);
}

async function callModel(model, messages, maxTokens) {
  const response = await nvidiaClient.chat.completions.create({
    model,
    messages,
    max_tokens: maxTokens,
    temperature: 0.7
  });
  return {
    content: response.choices[0].message.content,
    model  // return which model was used — useful for debugging
  };
}

// Streaming version for WebSocket
export async function routeAndStream(messages, recalledMemories = [], onToken, onDone) {
  const lastUserMsg = messages.findLast(m => m.role === 'user')?.content || '';
  const hasRecall = recalledMemories.length > 0;

  const model = (isSimpleQuery(lastUserMsg) && !hasRecall)
    ? MODELS.fast
    : MODELS.chat;

  const stream = await nvidiaClient.chat.completions.create({
    model,
    messages,
    max_tokens: 400,
    temperature: 0.7,
    stream: true
  });

  let fullReply = '';
  for await (const chunk of stream) {
    const token = chunk.choices[0]?.delta?.content || '';
    if (token) {
      fullReply += token;
      onToken(token);
    }
  }
  onDone(fullReply, model);
}
