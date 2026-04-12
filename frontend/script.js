const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');

// Onboarding Elements
const overlay = document.getElementById('onboarding-overlay');
const step1 = document.getElementById('onboard-step1');
const step2 = document.getElementById('onboard-step2');
const step3 = document.getElementById('onboard-step3');
const nameInput = document.getElementById('onboard-name-input');
const nextBtn = document.getElementById('onboard-next-btn');
const greetingName = document.getElementById('onboard-greeting-name');
const hobbyBtns = document.querySelectorAll('.hobby-btn');
const hobbiesNextBtn = document.getElementById('hobbies-next-btn');
const moodBtns = document.querySelectorAll('.mood-btn');
const mainUi = document.getElementById('main-chat-ui');
const resetBtn = document.getElementById('reset-onboard-btn');

let selectedHobbies = [];

// Drawer & Quick Actions
const hamburgerBtn = document.getElementById('hamburger-btn');
const closeDrawerBtn = document.getElementById('close-drawer-btn');
const sideDrawer = document.getElementById('side-drawer');
const drawerOverlay = document.getElementById('drawer-overlay');
const initialActions = document.getElementById('initial-actions');
const menuMoodInsight = document.getElementById('menu-mood-insight');

let hasStarted = false;

const BACKEND_URL = "https://aihealthcarebot-production.up.railway.app";
const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
      ? 'http://localhost:5000/chat' 
      : `${BACKEND_URL}/chat`;

console.log("Chat API initialized. Target:", API_URL);

const emotionMap = {
  'sadness': '😟 Sad',
  'anger': '😡 Angry',
  'anxiety': '😰 Anxious',
  'joy': '🙂 Joyful',
  'neutral': '😐 Neutral'
};

/* --- ONBOARDING FLOW --- */

function initOnboarding() {
    const savedName = localStorage.getItem('glaude_name');
    
    // If returning user, skip to chat
    if (savedName) {
        startMainChat(savedName, false);
    } else {
        // Show Step 1
        overlay.classList.remove('hidden');
        step1.classList.remove('hidden');
        step2.classList.add('hidden');
        if (step3) step3.classList.add('hidden');
        nameInput.focus();
    }
}

nameInput.addEventListener('input', () => {
    nextBtn.disabled = nameInput.value.trim().length === 0;
});

nameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !nextBtn.disabled) {
        goToStep2();
    }
});

nextBtn.addEventListener('click', goToStep2);

function goToStep2() {
    const name = nameInput.value.trim();
    if(!name) return;
    
    localStorage.setItem('glaude_name', name);
    greetingName.innerText = name;
    
    step1.classList.add('hidden');
    step2.classList.remove('hidden');
}

// Hobby Selection Logic
hobbyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const hobby = btn.getAttribute('data-hobby');
        if (selectedHobbies.includes(hobby)) {
            selectedHobbies = selectedHobbies.filter(h => h !== hobby);
            btn.classList.remove('selected');
        } else {
            if (selectedHobbies.length < 3) {
                selectedHobbies.push(hobby);
                btn.classList.add('selected');
            }
        }
    });
});

hobbiesNextBtn.addEventListener('click', goToStep3);

function goToStep3() {
    localStorage.setItem('glaude_hobbies', JSON.stringify(selectedHobbies));
    step2.classList.add('hidden');
    step3.classList.remove('hidden');
}

moodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const mood = btn.getAttribute('data-mood');
        localStorage.setItem('glaude_mood', mood);
        const name = localStorage.getItem('glaude_name');
        
        // Hide overlay and run chat
        overlay.classList.add('hidden');
        setTimeout(() => { startMainChat(name, true, mood); }, 500);
    });
});

resetBtn.addEventListener('click', () => {
    localStorage.removeItem('glaude_name');
    localStorage.removeItem('glaude_mood');
    localStorage.removeItem('glaude_hobbies');
    window.location.reload();
});

function startMainChat(userName, isFirstTime, initialMood = 'okay') {
    mainUi.classList.remove('hidden');
    chatMessages.innerHTML = ""; // Clear
    
    let botMsg = "";
    if (isFirstTime) {
        if (initialMood === 'good') botMsg = `Hey ${userName} 😊 I'm Glaude. I'm so glad to hear you're feeling good today! How can I help you keep that energy going?`;
        else if (initialMood === 'sad') botMsg = `Hey ${userName}. I'm Glaude. I'm sorry to hear you're not feeling great today. I'm here for you. What's on your mind?`;
        else botMsg = `Hey ${userName} 😊 I'm Glaude, your AI companion. How can I support you today?`;
    } else {
        botMsg = `Welcome back, ${userName}! 😊 How are you feeling today?`;
    }
    
    const div = document.createElement('div');
    div.className = 'message bot';
    div.innerHTML = `<div class="bubble">${botMsg}</div>`;
    chatMessages.appendChild(div);
    scrollToBottom();
}

/* --- CHAT LOGIC --- */

function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

messageInput.addEventListener('input', () => {
    sendBtn.disabled = messageInput.value.trim().length === 0;
});

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !sendBtn.disabled) {
        handleSend();
    }
});

sendBtn.addEventListener('click', handleSend);

function generateEmotionHTML(emotion, risk) {
    // Intentionally empty — emotion/risk are backend-only, not shown in chat UI
    return '';
}

function generateSuggestionsHTML(suggestions) {
    if (!suggestions || suggestions.length === 0) return '';
    let html = `<div class="suggestion-btns">`;
    suggestions.forEach(s => {
        if (s.includes("Breathing 🧘") || s.includes("breathe 🧘")) {
            const id = 'sugg-' + Math.random().toString(36).substr(2, 9);
            html += `<button class="suggestion-btn breathing-sugg-btn" id="${id}" onclick="startBreathing('${id}', 30)">${s}</button>`;
        } else {
            html += `<button class="suggestion-btn" onclick="sendAutomatedMessage('${s.replace(/'/g, "\\'").replace(/"/g, '&quot;')}')">${s}</button>`;
        }
    });
    html += `</div>`;
    return html;
}

function generateAlertHTML(alert) {
    if (!alert) return '';
    return `
      <div class="distress-alert">
         <strong>🚨 You are not alone.</strong>
         ${alert.message}<br>
         📞 Helpline: <b>${alert.helpline}</b>
      </div>
    `;
}

function generateActionHTML(action) {
    if (!action) return '';
    const id = 'action-' + Math.random().toString(36).substr(2, 9);
    
    if (action.type === 'breathing') {
        const duration = action.duration || 30;
        return `
          <button class="action-btn" id="${id}" onclick="startBreathing('${id}', ${duration})">
             ${action.label}
          </button>
        `;
    } 
    else if (action.type === 'emergency_support') {
         return `
          <button class="action-btn" style="background: linear-gradient(135deg, #b91c1c, #dc2626);" onclick="window.location.href='tel:9152987821'">
             ${action.label}
          </button>
        `;       
    }
    else {
        return `
          <button class="action-btn" style="background: #3b82f6;" onclick="sendAutomatedMessage('${action.label.replace(/'/g, "\\'")}')">
             ${action.label}
          </button>
        `;
    }
}

function appendUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'message user';
    div.innerHTML = `<div class="bubble">${text}</div>`;
    chatMessages.appendChild(div);
    scrollToBottom();
}

function showTypingIndicator() {
    const div = document.createElement('div');
    div.className = 'typing-dots';
    div.id = 'typing-indicator';
    div.innerHTML = `<span></span><span></span><span></span>`;
    chatMessages.appendChild(div);
    scrollToBottom();
}

function removeTypingIndicator() {
    const el = document.getElementById('typing-indicator');
    if (el) el.remove();
}

function showInsight(insight) {
    // Remove if existing insight box already on screen
    const existing = document.getElementById("insightBox");
    if (existing) existing.remove();

    // Map to latest bot active message
    const botMessages = document.querySelectorAll('.message.bot');
    if(botMessages.length === 0) return;
    const latestBotMsg = botMessages[botMessages.length - 1];

    const box = document.createElement("div");
    box.id = "insightBox";
    box.className = "insight-box";
    box.innerHTML = `
      <div style="margin-bottom: 6px; color: #3b82f6;">📊 <b>Mental Insight</b></div>
      <div>${insight}</div>
    `;

    latestBotMsg.appendChild(box);
    scrollToBottom();
}

function appendBotMessage(data) {
    const div = document.createElement('div');
    div.className = 'message bot';

    // ── Bubble: only reply text + distress alert (if high risk) ──
    let bubbleHTML = `<div class="bubble">`;
    bubbleHTML += `<div>${data.reply.replace(/\n/g, '<br>')}</div>`;
    bubbleHTML += generateAlertHTML(data.alert);   // only renders on high risk
    bubbleHTML += `</div>`;

    // ── Below bubble: suggestion chips ──
    const suggestionsHTML = generateSuggestionsHTML(data.suggestions);

    // ── Below bubble: action button ──
    const actionHTML = generateActionHTML(data.action);

    div.innerHTML = bubbleHTML + suggestionsHTML + actionHTML;

    chatMessages.appendChild(div);
    scrollToBottom();

    // Render Insights below the message wrapper if generated
    if (data.insight && data.insight !== "null" && data.insight.length > 5) {
       showInsight(data.insight);
       menuMoodInsight.innerHTML = `<p>${data.insight}</p>`;
    }
}

window.sendAutomatedMessage = async function(text) {
    messageInput.value = text;
    sendBtn.disabled = false;
    handleSend();
}

window.sendQuickAction = function(label) {
    let message = "";
    if (label.includes("Listener")) message = "I just want someone to listen to me";
    else if (label.includes("Coach")) message = "I need advice on my situation";
    else if (label.includes("Motivate")) message = "I need some motivation";
    else if (label.includes("CBT")) message = "I want help understanding my thoughts";
    else message = label;

    if (sideDrawer.classList.contains('open')) toggleDrawer();
    sendAutomatedMessage(message);
}

// Drawer Toggling
function toggleDrawer() {
    sideDrawer.classList.toggle('open');
    drawerOverlay.classList.toggle('visible');
}

hamburgerBtn.addEventListener('click', toggleDrawer);
closeDrawerBtn.addEventListener('click', toggleDrawer);
drawerOverlay.addEventListener('click', toggleDrawer);

async function handleSend() {
    const text = messageInput.value.trim();
    if (!text) return;

    messageInput.value = '';
    sendBtn.disabled = true;

    // Hide initial actions on first message
    if (!hasStarted) {
        hasStarted = true;
        initialActions.classList.add('hidden');
    }

    appendUserMessage(text);
    showTypingIndicator();
    
    const storedName = localStorage.getItem('glaude_name') || "";
    let storedHobbies = [];
    try { storedHobbies = JSON.parse(localStorage.getItem('glaude_hobbies') || "[]"); } catch(e) {}

    try {
        console.log("Sending request to:", API_URL);
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text, name: storedName, hobbies: storedHobbies })
        });
        
        if (!response.ok) throw new Error(`Server responded with ${response.status}`);
        
        const data = await response.json();
        removeTypingIndicator();
        
        appendBotMessage(data); 
        
    } catch (err) {
        console.error("API Error:", err);
        removeTypingIndicator();
        appendBotMessage({ 
          reply: "I'm having a little trouble connecting to my brain right now... the server might be waking up. Please try again in a moment! 💡",
          emotion: "neutral", risk_level: "low"
        });
    }
}

window.startBreathing = function(id, seconds) {
    const btn = document.getElementById(id);
    if(!btn) return;
    
    const wrapper = document.createElement('div');
    wrapper.className = 'breathing-mode';
    wrapper.innerHTML = `
      <div class="timer-circle" id="timer-${id}">${seconds}s</div>
      <div style="font-size: 0.9rem; color: var(--text-muted);">Breathe in... Hold... Breathe out...</div>
    `;
    
    btn.replaceWith(wrapper);
    scrollToBottom();
    
    let left = seconds;
    const interval = setInterval(() => {
        left--;
        const circ = document.getElementById(`timer-${id}`);
        if(circ) { circ.innerText = left + 's'; }
        
        if(left <= 0) {
            clearInterval(interval);
            if(circ) circ.innerText = '✅';
            setTimeout(() => { sendAutomatedMessage("I feel calmer after that breathing exercise."); }, 1000);
        }
    }, 1000);
}

// Boot sequence
initOnboarding();
