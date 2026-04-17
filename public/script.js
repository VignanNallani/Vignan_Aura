// AURA - Frontend Application
// Complete rewrite with all functionality

// ================================
// SECTION 1 - CONFIG & STATE
// ================================
const API_BASE = window.location.origin;
const state = {
  token: localStorage.getItem('aura_token'),
  user: JSON.parse(localStorage.getItem('aura_user') || 'null'),
  conversationHistory: [],
  isRecording: false,
  mediaRecorder: null,
  audioChunks: [],
  settings: {},
  recentMemories: [],
  isConnected: false,
  socket: null
};

// ================================
// SECTION 2 - AUTH
// ================================
function checkAuth() {
  if (state.token && state.user) {
    showChatScreen();
    initSocket();
    loadSettings();
    loadRecentMemories();
  } else {
    showAuthScreen();
  }
}

async function register(name, email, password) {
  try {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Registration failed');
    }

    state.token = data.token;
    state.user = data.user;
    
    localStorage.setItem('aura_token', state.token);
    localStorage.setItem('aura_user', JSON.stringify(state.user));
    
    showChatScreen();
    initSocket();
    loadSettings();
    loadRecentMemories();
    
    showToast('Account created successfully!', 'success');
  } catch (error) {
    showError(document.querySelector('#registerForm input[name="email"]'), error.message);
  }
}

async function login(email, password) {
  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Login failed');
    }

    state.token = data.token;
    state.user = data.user;
    
    localStorage.setItem('aura_token', state.token);
    localStorage.setItem('aura_user', JSON.stringify(state.user));
    
    showChatScreen();
    initSocket();
    loadSettings();
    loadRecentMemories();
    
    showToast('Welcome back!', 'success');
  } catch (error) {
    showError(document.querySelector('#loginForm input[name="email"]'), error.message);
  }
}

function logout() {
  state.token = null;
  state.user = null;
  state.conversationHistory = [];
  
  localStorage.removeItem('aura_token');
  localStorage.removeItem('aura_user');
  
  if (state.socket) {
    state.socket.disconnect();
  }
  
  showAuthScreen();
  showToast('Logged out successfully', 'success');
}

function showAuthScreen() {
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('chatScreen').style.display = 'none';
  clearErrors();
}

function showChatScreen() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('chatScreen').style.display = 'flex';
  
  // Update user info
  const userAvatar = document.getElementById('userAvatar');
  const userName = document.getElementById('userName');
  
  if (state.user) {
    userAvatar.textContent = state.user.name.charAt(0).toUpperCase();
    userName.textContent = state.user.name;
  }
}

// ================================
// SECTION 3 - CHAT
// ================================
async function sendMessage(text) {
  if (!text.trim()) return;
  
  // Add user message to UI
  addMessageBubble('user', text);
  
  // Add to conversation history
  state.conversationHistory.push({ role: 'user', content: text });
  
  // Clear input
  const messageInput = document.getElementById('messageInput');
  messageInput.value = '';
  autoResizeTextarea(messageInput);
  updateSendButton();
  
  // Show typing indicator
  showTypingIndicator();
  
  try {
    const response = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      },
      body: JSON.stringify({
        message: text,
        conversationHistory: state.conversationHistory
      })
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to send message');
    }
    
    // Hide typing indicator
    hideTypingIndicator();
    
    // Add assistant message
    addMessageBubble('assistant', data.reply, data.recalledMemories);
    
    // Add to conversation history
    state.conversationHistory.push({ role: 'assistant', content: data.reply });
    
    // Auto-play voice if enabled
    if (state.settings.voice_autoplay) {
      speakText(data.reply);
    }
    
    // Refresh recent memories
    loadRecentMemories();
    
  } catch (error) {
    hideTypingIndicator();
    showToast('Failed to send message: ' + error.message, 'error');
  }
}

function addMessageBubble(role, content, memories = []) {
  const messagesContainer = document.getElementById('messagesContainer');
  
  // Hide empty state if this is the first message
  const emptyState = document.getElementById('emptyState');
  if (emptyState) {
    emptyState.style.display = 'none';
  }
  
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? state.user.name.charAt(0).toUpperCase() : 'A';
  
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  
  const messageContent = document.createElement('div');
  messageContent.className = 'message-content';
  messageContent.textContent = content;
  
  bubble.appendChild(messageContent);
  
  // Add memory badge if memories were recalled
  if (memories && memories.length > 0) {
    const memoryBadge = document.createElement('div');
    memoryBadge.className = 'memory-badge';
    memoryBadge.innerHTML = `
      <span class="memory-badge-icon">🧠</span>
      Recalled: ${memories[0].content.substring(0, 50)}...
    `;
    bubble.appendChild(memoryBadge);
  }
  
  // Add action buttons
  const actions = document.createElement('div');
  actions.className = 'message-actions';
  
  const copyBtn = document.createElement('button');
  copyBtn.className = 'message-action';
  copyBtn.textContent = '📋';
  copyBtn.title = 'Copy message';
  copyBtn.onclick = () => {
    navigator.clipboard.writeText(content);
    showToast('Message copied to clipboard', 'success');
  };
  
  const speakBtn = document.createElement('button');
  speakBtn.className = 'message-action';
  speakBtn.textContent = '▶️';
  speakBtn.title = 'Speak message';
  speakBtn.onclick = () => speakText(content);
  
  actions.appendChild(copyBtn);
  actions.appendChild(speakBtn);
  bubble.appendChild(actions);
  
  messageDiv.appendChild(avatar);
  messageDiv.appendChild(bubble);
  
  messagesContainer.appendChild(messageDiv);
  
  // Scroll to bottom
  scrollToBottom();
}

function showTypingIndicator() {
  const existing = document.querySelector('.typing-indicator');
  if (existing) return;
  
  const messagesContainer = document.getElementById('messagesContainer');
  const indicator = document.createElement('div');
  indicator.className = 'typing-indicator';
  indicator.innerHTML = `
    <div class="typing-dots">
      <span></span>
      <span></span>
      <span></span>
    </div>
    <span>AURA is thinking...</span>
  `;
  
  messagesContainer.appendChild(indicator);
  scrollToBottom();
}

function hideTypingIndicator() {
  const indicator = document.querySelector('.typing-indicator');
  if (indicator) {
    indicator.remove();
  }
}

// ================================
// SECTION 4 - WEBSOCKET STREAMING
// ================================
function initSocket() {
  if (!state.token) return;
  
  try {
    state.socket = io({
      auth: {
        token: state.token
      }
    });
    
    state.socket.on('connect', () => {
      state.isConnected = true;
      updateConnectionStatus();
    });
    
    state.socket.on('disconnect', () => {
      state.isConnected = false;
      updateConnectionStatus();
    });
    
    state.socket.on('chat:token', (data) => {
      // Handle streaming tokens
      const lastMessage = document.querySelector('.message.assistant:last-child .message-content');
      if (lastMessage) {
        lastMessage.textContent += data.token;
      }
    });
    
    state.socket.on('chat:done', (data) => {
      hideTypingIndicator();
      addMessageBubble('assistant', data.reply, data.recalledMemories);
      state.conversationHistory.push({ role: 'assistant', content: data.reply });
      scrollToBottom();
    });
    
    state.socket.on('chat:error', (error) => {
      hideTypingIndicator();
      showToast('Chat error: ' + error.error, 'error');
    });
    
  } catch (error) {
    console.error('Socket initialization failed:', error);
  }
}

function sendStreamMessage(text) {
  if (!state.socket || !state.isConnected) {
    // Fallback to HTTP
    sendMessage(text);
    return;
  }
  
  state.socket.emit('chat:message', {
    message: text,
    sessionId: 'default'
  });
}

// ================================
// SECTION 5 - VOICE
// ================================
async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    state.mediaRecorder = new MediaRecorder(stream);
    state.audioChunks = [];
    
    state.mediaRecorder.ondataavailable = (event) => {
      state.audioChunks.push(event.data);
    };
    
    state.mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(state.audioChunks, { type: 'audio/webm' });
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      
      try {
        const response = await fetch(`${API_BASE}/api/transcribe`, {
          method: 'POST',
          body: formData
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error || 'Transcription failed');
        }
        
        // Put transcribed text in input
        const messageInput = document.getElementById('messageInput');
        messageInput.value = data.text;
        autoResizeTextarea(messageInput);
        updateSendButton();
        
      } catch (error) {
        showToast('Transcription failed: ' + error.message, 'error');
      }
      
      // Stop all tracks
      stream.getTracks().forEach(track => track.stop());
    };
    
    state.mediaRecorder.start();
    state.isRecording = true;
    
    // Update UI
    const voiceBtn = document.getElementById('voiceBtn');
    voiceBtn.classList.add('recording');
    
    const voiceOverlay = document.getElementById('voiceOverlay');
    voiceOverlay.style.display = 'flex';
    
  } catch (error) {
    showToast('Microphone access denied', 'error');
  }
}

function stopRecording() {
  if (state.mediaRecorder && state.isRecording) {
    state.mediaRecorder.stop();
    state.isRecording = false;
    
    // Update UI
    const voiceBtn = document.getElementById('voiceBtn');
    voiceBtn.classList.remove('recording');
    
    const voiceOverlay = document.getElementById('voiceOverlay');
    voiceOverlay.style.display = 'none';
  }
}

async function speakText(text) {
  try {
    const response = await fetch(`${API_BASE}/api/speak`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: text,
        voiceId: state.settings.voice_id || 'default'
      })
    });
    
    if (!response.ok) {
      throw new Error('TTS failed');
    }
    
    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);
    audio.play();
    
  } catch (error) {
    console.error('TTS error:', error);
  }
}

// ================================
// SECTION 6 - MEMORY SIDEBAR
// ================================
async function loadRecentMemories() {
  try {
    const response = await fetch(`${API_BASE}/memory/all?limit=5`, {
      headers: {
        'Authorization': `Bearer ${state.token}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to load memories');
    
    const data = await response.json();
    state.recentMemories = data.memories;
    
    renderRecentMemories();
    
  } catch (error) {
    console.error('Failed to load recent memories:', error);
  }
}

function renderRecentMemories() {
  const container = document.getElementById('recentMemoriesList');
  container.innerHTML = '';
  
  if (state.recentMemories.length === 0) {
    container.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No memories yet</p>';
    return;
  }
  
  state.recentMemories.forEach(memory => {
    const card = document.createElement('div');
    card.className = 'memory-card';
    card.onclick = () => {
      const messageInput = document.getElementById('messageInput');
      messageInput.value = `Tell me more about: ${memory.content.substring(0, 50)}...`;
      updateSendButton();
    };
    
    const sentiment = getSentimentInfo(memory.sentiment);
    
    card.innerHTML = `
      <div class="memory-content">${memory.content}</div>
      <div class="memory-meta">
        <span class="sentiment-dot" style="background: ${sentiment.color}"></span>
        <span>${formatTimeAgo(new Date(memory.created_at))}</span>
      </div>
    `;
    
    container.appendChild(card);
  });
  
  // Update memory count
  document.getElementById('memoryCount').textContent = state.recentMemories.length;
}

// ================================
// SECTION 7 - SETTINGS
// ================================
async function loadSettings() {
  try {
    const response = await fetch(`${API_BASE}/api/settings`, {
      headers: {
        'Authorization': `Bearer ${state.token}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to load settings');
    
    const data = await response.json();
    state.settings = data;
    
    // Update UI
    document.getElementById('voiceAutoplay').checked = data.voice_autoplay || false;
    document.getElementById('proactiveRecall').checked = data.proactive_recall !== false;
    document.getElementById('importanceThreshold').value = data.importance_threshold || 2;
    document.getElementById('importanceValue').textContent = data.importance_threshold || 2;
    
    if (data.voice_id) {
      document.getElementById('voiceSelect').value = data.voice_id;
    }
    
    // Load voices
    loadVoices();
    
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

async function saveSettings() {
  try {
    const settings = {
      voice_id: document.getElementById('voiceSelect').value,
      voice_autoplay: document.getElementById('voiceAutoplay').checked,
      proactive_recall: document.getElementById('proactiveRecall').checked,
      importance_threshold: parseInt(document.getElementById('importanceThreshold').value)
    };
    
    const response = await fetch(`${API_BASE}/api/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      },
      body: JSON.stringify(settings)
    });
    
    if (!response.ok) throw new Error('Failed to save settings');
    
    state.settings = settings;
    showToast('Settings saved successfully', 'success');
    closeSettingsModal();
    
  } catch (error) {
    showToast('Failed to save settings: ' + error.message, 'error');
  }
}

async function loadVoices() {
  try {
    const response = await fetch(`${API_BASE}/api/voices`, {
      headers: {
        'Authorization': `Bearer ${state.token}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to load voices');
    
    const voices = await response.json();
    const select = document.getElementById('voiceSelect');
    
    select.innerHTML = '<option value="default">Default</option>';
    
    voices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.id;
      option.textContent = voice.name;
      select.appendChild(option);
    });
    
  } catch (error) {
    console.error('Failed to load voices:', error);
  }
}

function openSettingsModal() {
  document.getElementById('settingsModal').style.display = 'flex';
  
  // Update display fields
  document.getElementById('displayName').value = state.user.name;
  document.getElementById('displayEmail').value = state.user.email;
}

function closeSettingsModal() {
  document.getElementById('settingsModal').style.display = 'none';
}

// ================================
// SECTION 8 - UI UTILITIES
// ================================
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slide-in-right 0.3s ease-out reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function showError(element, message) {
  clearErrors();
  
  const formGroup = element.closest('.form-group');
  const errorSpan = formGroup.querySelector('.form-error');
  
  if (errorSpan) {
    errorSpan.textContent = message;
  }
}

function clearErrors() {
  document.querySelectorAll('.form-error').forEach(span => {
    span.textContent = '';
  });
}

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function scrollToBottom() {
  const container = document.getElementById('messagesContainer');
  container.scrollTop = container.scrollHeight;
}

function autoResizeTextarea(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = Math.min(textarea.scrollHeight, 160) + 'px';
}

function updateSendButton() {
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');
  
  sendBtn.disabled = !messageInput.value.trim();
}

function updateConnectionStatus() {
  const status = document.getElementById('connectionStatus');
  const indicator = document.getElementById('connectionIndicator');
  
  if (state.isConnected) {
    status.classList.add('online');
    status.classList.remove('offline');
    status.querySelector('span').textContent = 'Online';
    
    if (indicator) {
      indicator.querySelector('.status-dot').style.background = 'var(--success)';
    }
  } else {
    status.classList.add('offline');
    status.classList.remove('online');
    status.querySelector('span').textContent = 'Offline';
    
    if (indicator) {
      indicator.querySelector('.status-dot').style.background = 'var(--error)';
    }
  }
}

function getSentimentInfo(sentiment) {
  const sentiments = {
    positive: { color: 'var(--sentiment-positive)', label: 'Positive' },
    neutral: { color: 'var(--sentiment-neutral)', label: 'Neutral' },
    negative: { color: 'var(--sentiment-negative)', label: 'Negative' },
    urgent: { color: 'var(--sentiment-urgent)', label: 'Urgent' }
  };
  
  return sentiments[sentiment] || sentiments.neutral;
}

// ================================
// SECTION 9 - INIT
// ================================
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication
  checkAuth();
  
  // Hide loading screen after a delay
  setTimeout(() => {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
      loadingScreen.classList.add('fade-out');
      setTimeout(() => {
        loadingScreen.style.display = 'none';
      }, 350);
    }
  }, 1500);
  
  // Show demo banner if demo mode
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('demo') === 'true') {
    showDemoBanner();
    loadDemoMemories();
  }
  
  // Show onboarding for first-time users
  if (!localStorage.getItem('aura_onboarding_shown')) {
    setTimeout(showOnboarding, 2000);
    localStorage.setItem('aura_onboarding_shown', 'true');
  }
  
  // Auth event listeners
  document.getElementById('loginToggleBtn').addEventListener('click', () => {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('loginToggleBtn').classList.add('active');
    document.getElementById('registerToggleBtn').classList.remove('active');
    clearErrors();
  });
  
  document.getElementById('registerToggleBtn').addEventListener('click', () => {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    document.getElementById('registerToggleBtn').classList.add('active');
    document.getElementById('loginToggleBtn').classList.remove('active');
    clearErrors();
  });
  
  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    login(formData.get('email'), formData.get('password'));
  });
  
  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    register(formData.get('name'), formData.get('email'), formData.get('password'));
  });
  
  // Chat event listeners
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');
  const voiceBtn = document.getElementById('voiceBtn');
  
  messageInput.addEventListener('input', updateSendButton);
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (messageInput.value.trim()) {
        sendMessage(messageInput.value);
      }
    }
  });
  
  messageInput.addEventListener('input', () => {
    autoResizeTextarea(messageInput);
  });
  
  sendBtn.addEventListener('click', () => {
    if (messageInput.value.trim()) {
      sendMessage(messageInput.value);
    }
  });
  
  voiceBtn.addEventListener('mousedown', startRecording);
  voiceBtn.addEventListener('mouseup', stopRecording);
  voiceBtn.addEventListener('mouseleave', stopRecording);
  
  // Touch events for mobile
  voiceBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startRecording();
  });
  
  voiceBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    stopRecording();
  });
  
  // Example prompt chips
  document.querySelectorAll('.prompt-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      messageInput.value = chip.dataset.prompt;
      updateSendButton();
      messageInput.focus();
    });
  });
  
  // Sidebar navigation
  document.getElementById('signOutBtn').addEventListener('click', logout);
  document.getElementById('openDashboardBtn').addEventListener('click', () => {
    window.location.href = 'dashboard.html';
  });
  
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const page = item.dataset.page;
      
      if (page === 'settings') {
        openSettingsModal();
      } else if (page === 'dashboard') {
        window.location.href = 'dashboard.html';
      }
    });
  });
  
  // Memory panel
  document.getElementById('togglePanelBtn').addEventListener('click', () => {
    const panel = document.getElementById('memoryPanel');
    panel.classList.toggle('collapsed');
    
    const toggle = document.getElementById('togglePanelBtn');
    toggle.textContent = panel.classList.contains('collapsed') ? '▶' : '◀';
  });
  
  document.getElementById('viewAllMemoriesBtn').addEventListener('click', () => {
    window.location.href = 'dashboard.html';
  });
  
  document.getElementById('viewAllMemoriesPanelBtn').addEventListener('click', () => {
    window.location.href = 'dashboard.html';
  });
  
  // Settings modal
  document.getElementById('closeSettingsBtn').addEventListener('click', closeSettingsModal);
  document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);
  
  document.getElementById('resetSettingsBtn').addEventListener('click', async () => {
    if (confirm('Reset all settings to defaults?')) {
      try {
        const response = await fetch(`${API_BASE}/api/settings/reset`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${state.token}`
          }
        });
        
        if (!response.ok) throw new Error('Failed to reset settings');
        
        await loadSettings();
        showToast('Settings reset to defaults', 'success');
        
      } catch (error) {
        showToast('Failed to reset settings: ' + error.message, 'error');
      }
    }
  });
  
  // Clear memories button
  document.getElementById('clearMemoriesBtn').addEventListener('click', async () => {
    if (confirm('Are you sure you want to clear all memories? This cannot be undone.')) {
      if (confirm('This will permanently delete all your memories. Are you absolutely sure?')) {
        try {
          // This would need to be implemented on the backend
          showToast('Memory clearing not yet implemented', 'warning');
        } catch (error) {
          showToast('Failed to clear memories: ' + error.message, 'error');
        }
      }
    }
  });
  
  // Demo banner
  document.getElementById('dismissBannerBtn').addEventListener('click', () => {
    document.getElementById('demoBanner').style.display = 'none';
  });
  
  document.getElementById('watchDemoBtn').addEventListener('click', () => {
    document.getElementById('demoBanner').style.display = 'none';
    messageInput.focus();
  });
  
  // Voice overlay click to stop
  document.getElementById('voiceOverlay').addEventListener('click', stopRecording);
  
  // Settings range slider
  const importanceThreshold = document.getElementById('importanceThreshold');
  const importanceValue = document.getElementById('importanceValue');
  
  importanceThreshold.addEventListener('input', () => {
    importanceValue.textContent = importanceThreshold.value;
  });
  
  // Modal overlay click to close
  document.querySelector('.modal-overlay').addEventListener('click', closeSettingsModal);
});

// ================================
// DEMO FUNCTIONS
// ================================
function showDemoBanner() {
  const banner = document.getElementById('demoBanner');
  banner.style.display = 'block';
}

async function loadDemoMemories() {
  const demoMemories = [
    "Had a call with Sarah from Sequoia — she's interested in the wearable angle",
    "Need to follow up with Raj about the Series A timeline by Friday",
    "Team decided to go React Native for the mobile app",
    "Revenue target: $50K ARR before raising",
    "My co-founder Marcus is strongest on the hardware side",
    "Investor concern: privacy and data ownership — need strong answer",
    "Key insight: people forget 70% of conversations within 24 hours",
    "Competitor analysis: Rewind AI does screen recording, we do voice + wearable",
    "Next milestone: 100 beta users by end of month",
    "Board advisor: Dr. Priya Nair, Stanford AI Lab — intro through Y Combinator"
  ];
  
  for (const content of demoMemories) {
    try {
      await fetch(`${API_BASE}/memory`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${state.token}`
        },
        body: JSON.stringify({ content })
      });
    } catch (error) {
      console.error('Failed to create demo memory:', error);
    }
  }
  
  // Reload memories after creating demo ones
  setTimeout(loadRecentMemories, 1000);
}

function showOnboarding() {
  const tooltips = document.getElementById('onboardingTooltips');
  tooltips.style.display = 'block';
  
  // Position tooltips
  const inputTooltip = document.getElementById('inputTooltip');
  const voiceTooltip = document.getElementById('voiceTooltip');
  const sidebarTooltip = document.getElementById('sidebarTooltip');
  
  // Position near input
  const messageInput = document.getElementById('messageInput');
  if (messageInput && inputTooltip) {
    const rect = messageInput.getBoundingClientRect();
    inputTooltip.style.bottom = (window.innerHeight - rect.top + 10) + 'px';
    inputTooltip.style.left = rect.left + 'px';
    inputTooltip.style.display = 'block';
  }
  
  // Position near voice button
  const voiceBtn = document.getElementById('voiceBtn');
  if (voiceBtn && voiceTooltip) {
    const rect = voiceBtn.getBoundingClientRect();
    voiceTooltip.style.bottom = (window.innerHeight - rect.top + 10) + 'px';
    voiceTooltip.style.left = rect.left + 'px';
    voiceTooltip.style.display = 'block';
  }
  
  // Position near sidebar
  const sidebar = document.querySelector('.sidebar');
  if (sidebar && sidebarTooltip) {
    const rect = sidebar.getBoundingClientRect();
    sidebarTooltip.style.top = '200px';
    sidebarTooltip.style.left = (rect.right + 10) + 'px';
    sidebarTooltip.style.display = 'block';
  }
  
  // Hide after 8 seconds
  setTimeout(() => {
    tooltips.style.display = 'none';
  }, 8000);
}
