// ------------------------------------------------------
// AURA – Frontend Script with Authentication
// ------------------------------------------------------

// DOM Elements
const chatContainer = document.getElementById("chatContainer");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const talkBtn = document.getElementById("talkBtn");
const resetBtn = document.getElementById("resetBtn");
const authContainer = document.getElementById("authContainer");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

// Auth State
let currentUser = null;
let authToken = null;

// WebSocket State
let socket;
let streamBuffer = '';

// ------------------------------------------------------
// WebSocket Functions
// ------------------------------------------------------
function connectSocket() {
  const token = localStorage.getItem('auraToken');
  socket = io({ auth: { token } });

  socket.on('connect', () => console.log('Socket connected'));
  socket.on('connect_error', (err) => console.error('Socket error:', err.message));

  socket.on('chat:typing', ({ typing }) => {
    document.getElementById('typing-indicator').style.display = typing ? 'block' : 'none';
  });

  socket.on('chat:token', ({ token }) => {
    streamBuffer += token;
    updateStreamingBubble(streamBuffer);
  });

  socket.on('chat:done', (data) => {
    finalizeStreamingBubble();
    streamBuffer = '';
    if (data.proactivelyRecalled) {
      renderRecallIndicator(data.recalledMemories);
    }
    speakResponse(streamBuffer);
  });
}

function sendMessageSocket(text) {
  if (!socket?.connected) return sendMessage(text); // fallback to HTTP
  if (!text) return;
  createStreamingBubble();
  socket.emit('chat:message', {
    message: text,
    sessionId: getOrCreateSessionId()
  });
  userInput.value = ''; // Clear input field
}

// ------------------------------------------------------
// Authentication Functions
// ------------------------------------------------------
function getAuthHeaders() {
  return {
    'Authorization': 'Bearer ' + authToken,
    'Content-Type': 'application/json'
  };
}

function showAuth() {
  authContainer.style.display = 'block';
  chatContainer.parentElement.style.display = 'none';
}

function showChat() {
  authContainer.style.display = 'none';
  chatContainer.parentElement.style.display = 'block';
}

async function register(e) {
  e.preventDefault();
  const formData = new FormData(registerForm);
  const data = {
    email: formData.get('email'),
    password: formData.get('password'),
    name: formData.get('name')
  };

  try {
    const response = await fetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();
    if (response.ok) {
      authToken = result.token;
      currentUser = result.user;
      localStorage.setItem('aura_token', authToken);
      localStorage.setItem('aura_user', JSON.stringify(currentUser));
      showChat();
      appendMessage(`Welcome to AURA, ${currentUser.name}!`, 'bot');
    } else {
      alert(result.error);
    }
  } catch (err) {
    alert('Registration failed: ' + err.message);
  }
}

async function login(e) {
  e.preventDefault();
  const formData = new FormData(loginForm);
  const data = {
    email: formData.get('email'),
    password: formData.get('password')
  };

  try {
    const response = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();
    if (response.ok) {
      authToken = result.token;
      currentUser = result.user;
      localStorage.setItem('aura_token', authToken);
      localStorage.setItem('aura_user', JSON.stringify(currentUser));
      showChat();
      appendMessage(`Welcome back to AURA, ${currentUser.name}!`, 'bot');
    } else {
      alert(result.error);
    }
  } catch (err) {
    alert('Login failed: ' + err.message);
  }
}

function logout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('aura_token');
  localStorage.removeItem('aura_user');
  showAuth();
  chatContainer.innerHTML = '';
}

// ------------------------------------------------------
// Append message to UI
// ------------------------------------------------------
function appendMessage(text, sender = "bot") {
  const msg = document.createElement("div");
  msg.classList.add("msg", sender);
  msg.textContent = text;
  chatContainer.appendChild(msg);
  chatContainer.scrollTop = chatContainer.scrollHeight;

  if (sender === "bot") speak(text);
}

// ------------------------------------------------------
// Typing bubble
// ------------------------------------------------------
function addTypingBubble() {
  const bubble = document.createElement("div");
  bubble.classList.add("msg", "typing");

  for (let i = 0; i < 3; i++) {
    const dot = document.createElement("span");
    bubble.appendChild(dot);
  }

  chatContainer.appendChild(bubble);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return bubble;
}

// ------------------------------------------------------
// Text-to-Speech (TTS)
// ------------------------------------------------------
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1;
  u.pitch = 1;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// ------------------------------------------------------
// Helper functions
// ------------------------------------------------------
function formatTimeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString)) / 1000);
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
  return Math.floor(seconds / 86400) + 'd ago';
}

// ------------------------------------------------------
// Send message to AURA
// ------------------------------------------------------
async function sendMessage(messageText = null) {
  const message = messageText || userInput.value.trim();
  if (!message) return;

  appendMessage(message, "user");
  if (!messageText) userInput.value = "";

  const typing = addTypingBubble();

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        message,
        sessionId: currentUser?.id || 'default'
      }),
    });

    if (!response.ok) {
      if (response.status === 401) {
        logout();
        return;
      }
      throw new Error('Request failed');
    }

    const data = await response.json();
    typing.remove();

    // Create AURA message element
    const auraMsg = document.createElement("div");
    auraMsg.classList.add("msg", "bot");
    if (data.proactivelyRecalled) {
      auraMsg.classList.add("proactive");
    }
    auraMsg.textContent = data.reply;
    chatContainer.appendChild(auraMsg);

    // Add recall indicator if proactively recalled
    if (data.proactivelyRecalled && data.recalledMemories?.length > 0) {
      const recallIndicator = document.createElement("div");
      recallIndicator.classList.add("recall-indicator");
      
      const recallPill = document.createElement("div");
      recallPill.classList.add("recall-pill");
      
      const recallDot = document.createElement("div");
      recallDot.classList.add("recall-dot");
      
      const topMemory = data.recalledMemories[0];
      const timeAgo = formatTimeAgo(topMemory.createdAt);
      const similarity = topMemory.similarity;
      
      recallPill.appendChild(recallDot);
      recallPill.appendChild(document.createTextNode(`Memory recalled · ${timeAgo} · ${similarity}% match`));
      
      recallIndicator.appendChild(recallPill);
      chatContainer.appendChild(recallIndicator);
    }

    chatContainer.scrollTop = chatContainer.scrollHeight;
    if (data.reply) speak(data.reply);
  } catch (err) {
    typing.remove();
    appendMessage("Sorry, I'm having trouble connecting. Please try again.", "bot");
  }
}

// ------------------------------------------------------
// Voice Recording with MediaRecorder API
// ------------------------------------------------------
let mediaRecorder;
let audioChunks = [];

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    
    mediaRecorder.ondataavailable = e => audioChunks.push(e.data);
    mediaRecorder.onstop = async () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      const formData = new FormData();
      formData.append('audio', blob, 'audio.webm');
      
      try {
        const res = await fetch('/voice', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + authToken },
          body: formData
        });
        const data = await res.json();
        if (data.transcript) {
          sendMessage(data.transcript);
        } else if (data.error) {
          appendMessage('Voice transcription failed: ' + data.error, 'bot');
        }
      } catch (err) {
        appendMessage('Voice transcription failed. Please try again.', 'bot');
      }
    };
    
    mediaRecorder.start();
    talkBtn.style.background = 'rgba(239, 68, 68, 0.2)';
    talkBtn.textContent = '🔴';
  } catch (err) {
    appendMessage('Microphone access denied. Please allow microphone access.', 'bot');
  }
}

function stopRecording() {
  if (mediaRecorder?.state === 'recording') {
    mediaRecorder.stop();
    mediaRecorder.stream.getTracks().forEach(track => track.stop());
    talkBtn.style.background = '';
    talkBtn.textContent = '🎙️';
  }
}

// ------------------------------------------------------
// Event Listeners
// ------------------------------------------------------
sendBtn.addEventListener("click", () => sendMessageSocket(userInput.value.trim()));
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessageSocket(userInput.value.trim());
  }
});

resetBtn.addEventListener("click", () => {
  chatContainer.innerHTML = "";
  appendMessage("Chat reset. How can I help you?", "bot");
});

// Voice recording event listeners
talkBtn.addEventListener("mousedown", startRecording);
talkBtn.addEventListener("mouseup", stopRecording);
talkBtn.addEventListener("mouseleave", stopRecording);

// Touch events for mobile
talkBtn.addEventListener("touchstart", (e) => {
  e.preventDefault();
  startRecording();
});
talkBtn.addEventListener("touchend", (e) => {
  e.preventDefault();
  stopRecording();
});

// Auth event listeners
if (registerForm) registerForm.addEventListener('submit', register);
if (loginForm) loginForm.addEventListener('submit', login);

// Auth toggle listeners
document.getElementById('showRegister')?.addEventListener('click', (e) => {
  e.preventDefault();
  loginForm.style.display = 'none';
  registerForm.style.display = 'block';
  document.getElementById('showRegister').style.display = 'none';
  document.getElementById('showLogin').style.display = 'block';
});

document.getElementById('showLogin')?.addEventListener('click', (e) => {
  e.preventDefault();
  loginForm.style.display = 'block';
  registerForm.style.display = 'none';
  document.getElementById('showRegister').style.display = 'block';
  document.getElementById('showLogin').style.display = 'none';
});

document.getElementById('logoutBtn')?.addEventListener('click', logout);
document.getElementById('dashboardBtn')?.addEventListener('click', () => {
  window.location.href = '/dashboard.html';
});

// ------------------------------------------------------
// Initialize on page load
// ------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  // Check for existing auth
  authToken = localStorage.getItem('aura_token');
  const userStr = localStorage.getItem('aura_user');
  
  if (authToken && userStr) {
    try {
      currentUser = JSON.parse(userStr);
      showChat();
      appendMessage(`Welcome back to AURA, ${currentUser.name}!`, 'bot');
      connectSocket(); // Initialize WebSocket connection
    } catch (err) {
      logout();
    }
  } else {
    showAuth();
  }
});
