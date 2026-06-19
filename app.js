"use strict";

const bot = new CustomerServiceBot();
const messages = document.getElementById("chatMessages");
const quickReplies = document.getElementById("quickReplies");
const form = document.getElementById("chatForm");
const input = document.getElementById("messageInput");
const resetButton = document.getElementById("resetButton");

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function createMessage(text, sender, isTyping = false) {
  const row = document.createElement("div");
  row.className = `message-row ${sender}${isTyping ? " typing" : ""}`;

  if (sender === "bot") {
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "AI";
    avatar.setAttribute("aria-hidden", "true");
    row.appendChild(avatar);
  }

  const content = document.createElement("div");
  content.className = "message-content";
  const bubble = document.createElement("div");
  bubble.className = "message";

  if (isTyping) {
    bubble.setAttribute("aria-label", "Assistant is typing");
    for (let i = 0; i < 3; i += 1) {
      const dot = document.createElement("span");
      dot.className = "typing-dot";
      bubble.appendChild(dot);
    }
  } else {
    bubble.textContent = text;
  }

  content.appendChild(bubble);

  if (!isTyping) {
    const time = document.createElement("span");
    time.className = "timestamp";
    time.textContent = formatTime();
    content.appendChild(time);
  }

  row.appendChild(content);
  return row;
}

function scrollToLatest() {
  messages.scrollTop = messages.scrollHeight;
}

function renderSuggestions(suggestions) {
  quickReplies.replaceChildren();
  suggestions.forEach((suggestion) => {
    const button = document.createElement("button");
    button.className = "quick-reply";
    button.type = "button";
    button.textContent = suggestion;
    button.addEventListener("click", () => sendMessage(suggestion));
    quickReplies.appendChild(button);
  });
}

function addMessage(text, sender) {
  messages.appendChild(createMessage(text, sender));
  scrollToLatest();
}

function getTypingDelay(text) {
  return Math.min(900, Math.max(420, text.length * 8));
}

function sendMessage(rawMessage) {
  const message = rawMessage.trim();
  if (!message) return;

  addMessage(message, "user");
  input.value = "";
  input.disabled = true;
  quickReplies.replaceChildren();

  const response = bot.reply(message);
  const typing = createMessage("", "bot", true);
  messages.appendChild(typing);
  scrollToLatest();

  window.setTimeout(() => {
    typing.remove();
    addMessage(response.text, "bot");
    renderSuggestions(response.suggestions);
    input.disabled = false;
    input.focus();
  }, getTypingDelay(response.text));
}

function startConversation() {
  bot.reset();
  messages.replaceChildren();
  const welcome = bot.welcome();
  addMessage(welcome.text, "bot");
  renderSuggestions(welcome.suggestions);
  input.disabled = false;
  input.value = "";
  input.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

resetButton.addEventListener("click", startConversation);

startConversation();
