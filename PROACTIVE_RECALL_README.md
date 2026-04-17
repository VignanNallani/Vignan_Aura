# AURA - Proactive Memory Engine Setup

## 🚀 What You Just Built

AURA now has a **proactive recall engine** that transforms it from a generic chatbot into a true memory layer. Here's what changed:

### ✨ The Magic
- **Proactive recall**: AURA automatically surfaces relevant memories WITHOUT being asked
- **Semantic search**: Vector embeddings understand meaning, not just keywords  
- **Conversation context**: Remembers what was said earlier in the session
- **Smart filtering**: Only saves meaningful messages, not "hi" or "what time is it"

### 🎯 The "Wow" Moment
User says: "I have a meeting with Sarah about the Q4 budget"
AURA replies: "You mentioned Sarah is your marketing lead last month, and you said the Q4 budget was $50k. Should I pull up those notes?"

## 🛠️ Setup Instructions

### 1. Database Setup (Required)

```bash
# Install PostgreSQL with pgvector extension
# macOS:
brew install postgresql pgvector

# Ubuntu:
sudo apt-get install postgresql postgresql-contrib
# Then install pgvector: https://github.com/pgvector/pgvector
```

```sql
-- Run this SQL in your PostgreSQL database
psql -d your_db_name -f database_schema.sql
```

### 2. Environment Variables

Create `.env` file:

```bash
# Required
OPENAI_API_KEY=your_openai_api_key_here
DATABASE_URL=postgresql://username:password@localhost:5432/aura_db

# Optional
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
PORT=3000
```

### 3. Start the Server

```bash
npm install
npm start
```

Visit: http://localhost:3000

## 🧪 Testing the Proactive Recall

### Step 1: Create Some Memories
Chat with AURA and tell it substantive things:

```
User: My favorite color is blue
User: I'm working on a project called Phoenix that launches in Q4
User: Sarah from marketing is my lead on the budget proposal
User: The Q4 marketing budget is $50,000 total
```

### Step 2: Wait 5 Minutes
The system ignores recent messages to avoid immediate echo.

### Step 3: Trigger Proactive Recall
Say something semantically related:

```
User: I have a meeting with Sarah about the Phoenix project
```

### Expected Result
AURA should reply with:
```
"You mentioned Sarah is your marketing lead, and Phoenix is your Q4 project. Should I pull up the budget notes?"
```

You'll see a **purple pulsing pill** under AURA's reply indicating proactive recall fired.

## 🏗️ Architecture Overview

### Core Components

1. **`lib/memoryManager.js`** - PostgreSQL + vector embeddings
2. **`lib/promptBuilder.js`** - Injects memories into GPT prompts  
3. **`lib/sessionContext.js`** - Short-term conversation memory
4. **`server.js`** - New chat endpoint with proactive pipeline

### The Pipeline

```
User message → Generate embedding → Search memories → Build prompt → GPT → Response
                                    ↓
                              If similarity > 82%
                                    ↓
                              Inject into system prompt
```

### Key Thresholds

- **Similarity threshold**: 0.82 (82% match)
- **Session memory**: 12 messages, 30 minutes TTL
- **Memory filtering**: Ignores questions, greetings, short messages

## 🎨 Frontend Changes

- **Recall indicator**: Purple pill with similarity score and time
- **Session management**: Automatic session ID generation
- **Enhanced messaging**: Shows when proactive recall fires

## 🔧 Configuration

### Tuning Proactive Recall

Edit `lib/memoryManager.js`:

```javascript
const SIMILARITY_THRESHOLD = 0.82; // Lower = more recall, Higher = less
```

### Memory Filtering

Edit `lib/promptBuilder.js`:

```javascript
// Add more signals to always save
const memorySignals = [
  'remember', 'note', 'save', 'decided', 'agreed', 'meeting',
  'told', 'said', 'planning', 'working on', 'project', 'deadline',
  'important', 'budget', 'goal', 'idea', 'think', 'realized'
];
```

## 🚀 Next Steps for VC Demo

1. **Add authentication** - Replace demo-user with real JWT auth
2. **Memory dashboard** - UI to browse/search memories  
3. **Entity extraction** - Better people/project/date recognition
4. **Voice improvements** - Better TTS for memory responses
5. **Mobile app** - React Native for on-the-go memory

## 💡 The Demo Script That Gets Funding

```
User: "Hey AURA, I have a meeting with Sarah at 2pm about the Q4 marketing budget"

AURA: "You told me Sarah is your marketing lead last month, and the Q4 budget is $50k with $20k for digital ads. Should I pull up the full notes?"

User: "Wow, yes please"

AURA: "Here's what you said: $50k total, $20k digital ads, $15k events, $15k contingency. You also mentioned Sarah prefers data-driven presentations."
```

This shows: voice input, proactive recall, semantic understanding, and contextual assistance.

## 🎯 You're Now Fundable

**Before**: Generic chatbot with note-taking features  
**After**: Proactive memory layer that surfaces the right information at the right moment

This is the feature that differentiates AURA from every other AI assistant. The proactive recall engine is your moat.

---

**Ready for investors?** The core engine is complete. Focus on the demo script above and you'll have a compelling story for VCs.
