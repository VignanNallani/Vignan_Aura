# 🧠 AURA - Your Proactive AI Memory Layer

<div align="center">

![AURA Logo](public/favicon.svg)

**AURA is not just another chatbot - it's your proactive second brain that remembers what matters, when it matters.**

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Production%20Ready-brightgreen.svg)]()

[Live Demo](#) • [Documentation](#) • [Report Bug](#) • [Request Feature](#)

</div>

## ✨ The Magic

> **User**: "I have a meeting with Sarah about the Q4 budget"
> 
> **AURA**: "You mentioned Sarah is your marketing lead last month, and you said the Q4 budget was $50k. Should I pull up those notes?"

AURA automatically surfaces relevant memories **WITHOUT being asked**, transforming from a passive tool into an active partner.

## 🚀 What Makes AURA Different

### 🔥 **Proactive Recall Engine**
- Automatically surfaces relevant information based on conversation context
- 82% semantic similarity threshold for intelligent memory retrieval
- Ignores trivial messages ("hi", "what time is it") - only saves what matters

### 🗣️ **Advanced Voice Interface**
- Real-time waveform visualization using Web Audio API
- Editable transcriptions with ElevenLabs TTS integration
- Voice recording with pulsing animation indicators

### 🧠 **Semantic Memory System**
- 4096-dimensional vector embeddings (via NVIDIA)
- PostgreSQL + pgvector for efficient similarity search
- Entity extraction (people, projects, decisions, dates, amounts)

### 📊 **Interactive Dashboard**
- Memory timeline with expandable cards
- Semantic search with similarity scores
- D3.js memory graph visualizations
- Sentiment analysis with progress bars

### 🎨 **Modern Dark Theme UI**
- Mobile-first responsive design
- Real-time WebSocket communication
- Toast notification system
- Professional animations and micro-interactions

## 🛠️ Tech Stack

### Backend
- **Node.js** + **Express** - Runtime and framework
- **PostgreSQL** + **pgvector** - Vector database for semantic search
- **Socket.IO** - Real-time communication
- **OpenAI GPT** + **NVIDIA embeddings** - AI models
- **JWT** + **bcrypt** - Authentication and security
- **Pino** - Structured logging

### Frontend
- **Vanilla JavaScript ES6+** - Modern web standards
- **CSS3** + **CSS Grid/Flexbox** - Styling and layout
- **Web Audio API** - Voice recording and visualization
- **D3.js** - Data visualization
- **ElevenLabs** - Text-to-speech

### Infrastructure
- **Docker** + **Docker Compose** - Containerization
- **Redis** - Session management
- **Rate limiting** + **Helmet** - Security middleware

## 📦 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL with pgvector extension
- OpenAI API key
- ElevenLabs API key (optional, for voice features)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/vikasnallani/vignan_aura.git
cd vignan_aura
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
cp .env.example .env
# Edit .env with your API keys and database URL
```

4. **Setup database**
```bash
# Create PostgreSQL database with pgvector extension
psql -d your_db_name -f database_schema.sql
```

5. **Start the server**
```bash
npm start
# or for development
npm run dev
```

6. **Visit the application**
```
http://localhost:3000
```

## 🔧 Configuration

### Environment Variables
```bash
# Required
OPENAI_API_KEY=your_openai_api_key_here
DATABASE_URL=postgresql://username:password@localhost:5432/aura_db
JWT_SECRET=your_jwt_secret_here

# Optional
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
PORT=3000
FRONTEND_URL=http://localhost:3000
```

### Proactive Recall Settings
Edit `lib/memoryManager.js` to tune the recall sensitivity:

```javascript
const SIMILARITY_THRESHOLD = 0.82; // Lower = more recall, Higher = less
```

## 📱 Features

### 🎯 Core Functionality
- ✅ **Proactive Memory Recall** - Automatic context-aware memory retrieval
- ✅ **Voice Interaction** - Natural conversation with waveform visualization
- ✅ **Semantic Search** - Find memories by meaning, not just keywords
- ✅ **Smart Filtering** - Only saves meaningful conversations
- ✅ **Session Management** - Short-term conversation context

### 🎨 User Interface
- ✅ **Modern Dark Theme** - Professional, easy-on-the-eyes design
- ✅ **Mobile Responsive** - Works seamlessly on all devices
- ✅ **Real-time Updates** - Live connection status and typing indicators
- ✅ **Interactive Dashboard** - Memory timeline, search, and analytics
- ✅ **Settings Panel** - Customize voice, recall sensitivity, and preferences

### 🔒 Security & Performance
- ✅ **JWT Authentication** - Secure user sessions
- ✅ **Rate Limiting** - Prevent API abuse
- ✅ **Input Validation** - Protect against malicious inputs
- ✅ **Error Handling** - Graceful failure recovery
- ✅ **Logging** - Comprehensive audit trails

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│                 │    │                 │    │                 │
│  - Voice UI     │◄──►│  - Express API  │◄──►│  - PostgreSQL   │
│  - Dashboard    │    │  - Socket.IO    │    │  - pgvector     │
│  - Settings     │    │  - Memory Mgmt  │    │  - Embeddings   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         │              │   AI Services   │              │
         └──────────────►│                 │◄─────────────┘
                        │  - OpenAI GPT   │
                        │  - NVIDIA Embed │
                        │  - ElevenLabs   │
                        └─────────────────┘
```

## 🧪 Testing Proactive Recall

1. **Create memories** by having substantive conversations:
```
User: My favorite color is blue
User: I'm working on project Phoenix that launches in Q4
User: Sarah from marketing is my lead on the budget proposal
```

2. **Wait 5 minutes** (system ignores recent messages to avoid echo)

3. **Trigger recall** with related context:
```
User: I have a meeting with Sarah about Phoenix
```

4. **Expected result**: AURA proactively surfaces relevant memories with a purple indicator.

## 📊 Memory Dashboard Features

- **Memory Timeline**: Chronological view with expandable cards
- **Semantic Search**: Find memories by meaning with similarity scores
- **Statistics Grid**: Animated counters for memory insights
- **Memory Graph**: Interactive D3.js visualization of connections
- **Sentiment Analysis**: Progress bars showing emotional trends
- **Memory Management**: Delete, edit, and organize memories

## 🔮 Future Roadmap

- [ ] **Mobile App** - React Native for on-the-go memory access
- [ ] **Team Collaboration** - Shared memory spaces for groups
- [ ] **Advanced Analytics** - Memory patterns and insights
- [ ] **Integrations** - Calendar, email, and third-party apps
- [ ] **Offline Mode** - Local memory storage and sync
- [ ] **Multi-language Support** - Global accessibility

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenAI** - For the powerful GPT models
- **NVIDIA** - For free embedding models
- **ElevenLabs** - For high-quality voice synthesis
- **PostgreSQL** - For the robust database with pgvector
- The entire open-source community for making this project possible

## 📞 Contact

**Vignan Naidu Nallani**
- GitHub: [@vignannallani](https://github.com/vignannallani)
- Project Link: [https://github.com/vignannallani/vignan_aura](https://github.com/vignannallani/vignan_aura)

---

<div align="center">

**⭐ If this project helped you, please give it a star!**

Made with ❤️ by [Vignan Naidu Nallani](https://github.com/vignannallani)

</div>
