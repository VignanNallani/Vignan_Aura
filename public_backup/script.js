// ------------------------------------------------------
// AURA – Frontend Script (Clean + Essential + Complete)
// ------------------------------------------------------

// DOM Elements
const chatContainer = document.getElementById("chatContainer");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const talkBtn = document.getElementById("talkBtn");
const resetBtn = document.getElementById("resetBtn");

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
// SEND MESSAGE → server
// ------------------------------------------------------
async function sendMessage() {
  const text = userInput.value.trim();
  if (!text) return;

  appendMessage(text, "user");
  userInput.value = "";

  const typing = addTypingBubble();

  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });

    const data = await res.json();
    typing.remove();
    appendMessage(data.reply || "⚠️ AURA had no reply.");
  } catch (err) {
    typing.remove();
    appendMessage("⚠️ Error connecting to AURA server.");
    console.error(err);
  }
}

// ------------------------------------------------------
// Event Listeners
// ------------------------------------------------------
sendBtn.addEventListener("click", sendMessage);
userInput.addEventListener("keydown", e => { if (e.key === "Enter") sendMessage(); });

resetBtn.addEventListener("click", () => {
  chatContainer.innerHTML = "";
  appendMessage("👋 Hi, I’m AURA — your smart study buddy! Ask me anything, or tap 🎙️ to talk.");
});

// ------------------------------------------------------
// Voice Input
// ------------------------------------------------------
let recognition;

if ("webkitSpeechRecognition" in window) {
  recognition = new webkitSpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;

  talkBtn.addEventListener("click", () => {
    recognition.start();
    appendMessage("🎧 Listening...", "bot");
  });

  recognition.onresult = e => {
    const transcript = e.results[0][0].transcript;
    userInput.value = transcript;
    sendMessage();
  };

  recognition.onerror = () => {
    appendMessage("⚠️ Voice input error.", "bot");
  };
} else {
  talkBtn.style.display = "none";
}
