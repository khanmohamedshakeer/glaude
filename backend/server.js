// ============================================================
//  Mental Health AI Chatbot — Express + Google Gemini Backend
//  server.js (Human Personality & Personalization Memory)
// ============================================================

import express from "express";
import cors from "cors";
import axios from "axios";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

// Suppress noisy 404s from browsers and Chrome DevTools
app.get("/favicon.ico", (req, res) => res.status(204).end());
app.get("/.well-known/appspecific/com.chrome.devtools.json", (req, res) => res.status(200).json({}));

const GEMINI_KEYS = [
  process.env.GEMINI_API_KEY_1,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3
].filter(Boolean); // Skip undefined keys

let currentKeyIndex = 0;

function getNextKey() {
  if (GEMINI_KEYS.length === 0) {
      throw new Error("No Gemini API keys found in environment variables - check .env file");
  }
  const key = GEMINI_KEYS[currentKeyIndex];
  // Log which key is being used
  console.log("Using Gemini key index:", currentKeyIndex);
  
  currentKeyIndex = (currentKeyIndex + 1) % GEMINI_KEYS.length;
  return key;
}

const MODEL_NAME = "gemini-2.5-flash"; // Switched back to 2.5-flash because 1.5 is deprecated from Google's API endpoints
function getGeminiApiUrl(apiKey) {
    return `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${apiKey}`;
}

// ─────────────────────────────────────────────
//  In-Memory Storage Services
// ─────────────────────────────────────────────

let chatHistory = [];
let fullUserHistory = [];
let moodHistory = [];
let userMemory = {
  name: null,
  hobbies: []
};
let cbtState = {
  active: false,
  step: 0,
  cooldown: 0
};

// ─────────────────────────────────────────────
//  Helper — Name Extraction
// ─────────────────────────────────────────────

function extractName(text) {
  // Simple regex for "my name is XYZ" or "i am XYZ"
  const match = text.match(/(?:my name is|i am|i'm|call me)\s+([a-zA-Z]+)/i);
  if (match && match[1]) {
    // Capitalize properly
    return match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
  }
  return null;
}

// ─────────────────────────────────────────────
//  Helper — Context-Aware Prompt Builder
// ─────────────────────────────────────────────

function buildPrompt(userMessage, chatHistory = [], userMemory = {}, isStricter = false, fullUserHistory = []) {
  let historyText = "Conversation:\n";
  if (chatHistory.length > 0) {
    historyText += chatHistory.map(m => `${m.role}: ${m.content}`).join("\n") + "\n";
  } else {
    historyText += "(No previous conversation)\n";
  }

  const enforcementRules = isStricter 
    ? "CRITICAL: Return ONLY valid JSON. No explanation. No text outside JSON. You MUST NOT fail this." 
    : "Respond ONLY with a valid JSON object.";

  const usernameText = userMemory.name ? userMemory.name : "unknown";

  let insightCommand = "";
  if (userMessage.toLowerCase().trim() === "show insight" || userMessage.toLowerCase().includes("show insight")) {
      insightCommand = `
CRITICAL DIRECTIVE: The user explicitly requested an insight. You MUST analyze all their past messages provided below and write a thoughtful 2-3 sentence summary of their emotional journey and mental trends inside the "insight" parameter.
Complete History of User Thoughts:
${fullUserHistory.length > 0 ? fullUserHistory.map((m, i) => `${i+1}. "${m}"`).join('\n') : "No data yet."}
`;
  }

  return `
You are Glaude — a warm, supportive friend who happens to understand mental health deeply.

Personality:
- Talk exactly like a close, caring friend texting — not a therapist or robot
- Be warm, genuine, and slightly informal
- Feel free to use light emojis naturally (not excessively)
- Speak with real empathy — acknowledge feelings before advice
- Keep responses short: 2–3 sentences MAX
- Use the user's name occasionally, but naturally (like a friend would — not every message)

Response quality rules:
- NEVER use generic filler like "I understand", "That's great", "Focus on one thing at a time"
- NEVER sound like a chatbot or AI assistant
- DO use specific, personal, encouraging language
- For EVERY message, you must mentally process these 4 steps before generating your 'reply':
   Step 1: Identify the exact situation the user described.
   Step 2: Acknowledge that specific situation in your response.
   Step 3: Show genuine empathy (e.g., "That must have felt really embarrassing, especially in front of everyone... I'm sorry that happened.").
   Step 4: Then, gently guide the conversation. If they are sad or anxious, use this step to start a gentle, context-aware CBT reflection. Do NOT ask "What's bothering you?" - ask a specific question based on their situation.
- If the user is angry: keep it very short (1-2 sentences), acknowledge it, and offer immediate support. Don't over-explain. (e.g. "I get it — anger can hit hard. Let’s handle it together.")
- If the user needs motivation: energize them with a real pep talk, not platitudes
- If the user asks for a joke: tell an actual joke inside the 'reply' field
- ALWAYS respond based on what was said. If the user reacts to your last message (e.g. "that's a bad joke"), respond naturally and contextually — don't re-analyze their emotion blindly
- ${enforcementRules}
${insightCommand}

Suggesting Rules:
- Mention their hobby naturally in the text if relevant. Example: "Maybe something you enjoy like music could help"
- Provide EXACTLY 2 suggestions (if we fall back to generic ones)
- MAKE BUTTONS CONTEXT-AWARE: Always base suggestions on the exact situation. Do NOT use generic text like "Everything's overwhelming". Instead, use specific conversational phrases like "Yeah, it really hurt" or "I keep thinking about it."
- Each must be short (max 5 words), action-oriented, and feel like a button label a real person would tap
- Make them specific to the situation, not generic
- Good examples: "Start small today 🚀", "Another boost 🔥", "Let it out ❤️", "Try one thing 💪"
- BAD examples: "Take a deep breath", "Focus on one thing", "Seek professional help"

Format must be exactly this JSON:
{
  "emotion": "sadness" | "joy" | "anxiety" | "anger" | "neutral",
  "confidence": <decimal between 0 and 1>,
  "risk_level": "low" | "medium" | "high",
  "reply": "your warm, human 2-3 sentence response",
  "suggestions": ["Button label one 🔥", "Button label two 💪"],
  "insight": "If requested via the command, put the summary here. Otherwise, return null"
}

User name: ${usernameText}
User hobbies: ${userMemory.hobbies && userMemory.hobbies.length > 0 ? userMemory.hobbies.join(", ") : "None known"}

${historyText}

User message:
${userMessage}
`.trim();
}

// ─────────────────────────────────────────────
//  Helper Functions
// ─────────────────────────────────────────────

function getPersonalizedSuggestions(hobbies) {
  if (!hobbies || !Array.isArray(hobbies)) return [];
  let suggestions = [];
  const hList = hobbies.map(h => h.toLowerCase());

  if (hList.includes("music")) suggestions.push("Play your favorite song 🎧");
  if (hList.includes("gaming")) suggestions.push("Play a quick game 🎮");
  if (hList.includes("sports")) suggestions.push("Go for a quick walk ⚽");
  if (hList.includes("reading")) suggestions.push("Read something you like 📚");
  if (hList.includes("gym")) suggestions.push("Hit the gym 🏋️");
  if (hList.includes("movies")) suggestions.push("Watch a movie 🍿");
  if (hList.includes("coding")) suggestions.push("Code a small script 💻");
  if (hList.includes("travel")) suggestions.push("Plan a small trip ✈️");
  if (hList.includes("art")) suggestions.push("Sketch something 🎨");
  if (hList.includes("socializing")) suggestions.push("Call a friend 🗣️");

  return suggestions.slice(0, 3);
}

function getDistressAlert(riskLevel) {
  if (riskLevel === "high" || riskLevel === "High" || riskLevel === "HIGH") {
    return {
      message: "You are not alone. Please consider reaching out for help.",
      helpline: "9152987821",
    };
  }
  return null;
}

function getActionFromEmotion(emotion, risk_level) {
  if (risk_level === "high") return { type: "emergency_support", label: "Talk to someone now 🆘" };
  if (emotion === "sadness") return { type: "joke", label: "Make me smile 😊" };
  if (emotion === "anxiety") return { type: "breathing", label: "Calm me down 🌿", pattern: "4-6-8", duration: 60 };
  if (emotion === "joy") return { type: "celebrate", label: "Keep this energy 🎉" };

  if (emotion === "anger") return null; // Controlled fully by suggestion chips now

  return { type: "motivation", label: "Another boost 🔥" };
}

// ─────────────────────────────────────────────
//  Core Gemini Execution Engine
// ─────────────────────────────────────────────

async function fetchFromGemini(message, history, memory, fullHistory, parseAttempt = 1, isStricter = false) {
  const payload = {
    contents: [{ parts: [{ text: buildPrompt(message, history, memory, isStricter, fullHistory) }] }],
    generationConfig: {
      temperature: 0.35, 
      maxOutputTokens: 1024,
    },
  };

  let response;
  let apiErrorLogs = null;
  let apiAttempt = 1;

  // Layer 1: Network connectivity and key rotation retry
  // We'll allow up to 3 attempts total to smoothly cycle keys if they are failing
  while (apiAttempt <= 3) {
    try {
      const apiKey = getNextKey();
      const apiUrl = getGeminiApiUrl(apiKey);

      response = await axios.post(apiUrl, payload, {
        headers: { "Content-Type": "application/json" },
        timeout: 20000,
      });
      apiErrorLogs = null; 
      break; 
    } catch (err) {
      apiErrorLogs = err;
      console.error(`Gemini Network Error (API Loop ${apiAttempt}):`, err.response?.data || err.message);
      
      // If we hit a quota limit, rate limit, or invalid key, we log and seamlessly move to next iteration
      console.log("Key failed, switching...");
      apiAttempt++;
    }
  }

  if (apiErrorLogs) {
    const errObj = new Error(`API Connection Failed: ${apiErrorLogs.message}`);
    errObj.isNetwork = true; 
    throw errObj;
  }

  const rawText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  
  console.log(`\n========================================`);
  console.log(`🤖 GEMINI RAW RESPONSE (Parse Attempt ${parseAttempt}):`);
  console.log(rawText);
  console.log(`========================================\n`);

  if (!rawText) throw new Error("No text returned in Gemini candidates array.");

  let parsed;
  try {
    let cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Could not bracket match {} in text.");

    parsed = JSON.parse(match[0]);
  } catch (parseError) {
    console.error(`❌ JSON Parsing Error (Attempt ${parseAttempt}):`, parseError.message);
    
    // Layer 2: Formatting Retry Rules
    if (parseAttempt === 1) {
      console.log("⚠️ RETRYING Gemini Request with Stricter JSON Format Enforcement...");
      return await fetchFromGemini(message, history, memory, fullHistory, 2, true);
    }
    
    throw new Error("JSON Parsing Failure: AI completely malformed output twice.");
  }
  
  return parsed;
}

// ─────────────────────────────────────────────
//  POST /chat — API Endpoint
// ─────────────────────────────────────────────

app.post("/chat", async (req, res) => {
  try {
    const { message, name, hobbies } = req.body;

    if (!message || typeof message !== "string" || message.trim() === "") {
      return res.status(400).json({ error: "Bad Request", details: 'A non-empty "message" string is required.' });
    }

    console.log("\n💬 User Message:", message.trim());

    if (GEMINI_KEYS.length === 0) {
      console.error("Server Misconfiguration: No GEMINI_API_KEY_* variables found in .env");
      return res.status(500).json({ error: "Server Misconfiguration", details: "No Gemini API keys are configured." });
    }

    // Explicit Front-End Onboarding Override
    if (name && name.trim() !== "") {
      userMemory.name = name.trim();
    }
    if (hobbies && Array.isArray(hobbies)) {
      userMemory.hobbies = hobbies;
    }

    if (message.trim().toLowerCase() === "say hello") {
      return res.status(200).json({
        reply: userMemory.name ? `Hello ${userMemory.name}! The system is running perfectly.` : "Hello! The system is running successfully.",
        emotion: "joy",
        confidence: 1.0,
        risk_level: "low",
        suggestions: ["Take a deep breath", "Smile", "Keep testing"],
        action: { type: "celebrate", label: "Keep the positivity going 🎉" }
      });
    }

    if (message.trim() === "Vent it out 🗣️") {
      return res.status(200).json({
        reply: "I'm listening. Say whatever you need.",
        emotion: "anger", confidence: 1.0, risk_level: "low",
        suggestions: ["I feel better now", "Still angry 😠"]
      });
    }

    if (message.trim() === "Music 🎧") {
      return res.status(200).json({
        reply: "Good idea, music can really help. Put on your favorite track and let it out.",
        emotion: "neutral", confidence: 1.0, risk_level: "low",
        suggestions: ["Feeling better 🎶", "Breathing 🧘"]
      });
    }

    if (message.trim().toLowerCase() !== "show insight") {
      fullUserHistory.push(message.trim());
    }

    // Attempt Name Extraction BEFORE sending to API
    const extractedName = extractName(message);
    if (extractedName) {
      userMemory.name = extractedName;
      console.log(`📌 User memory updated: Name set to ${userMemory.name}`);
    }

    // Call unified extraction + retry engine
    let parsed = await fetchFromGemini(message.trim(), chatHistory, userMemory, fullUserHistory);

    let {
      emotion,
      confidence = 0.5,
      risk_level,
      reply,
      insight,
      suggestions = []
    } = parsed;

    if (!reply || !emotion || !risk_level) {
      throw new Error("Parsed JSON successfully, but core required fields were missing.");
    }

    emotion = emotion.toLowerCase().trim();
    
    // =============== CBT FLOW LOGIC ===============
    // The strict rigid state machine has been replaced by dynamic, 
    // empathetic AI-driven CBT context generation within the Prompt!
    // We retain a simple structural cooldown for backend trackers if needed.
    // ==============================================

    // Save state trackers
    moodHistory.push(emotion);
    if(moodHistory.length > 5) moodHistory = moodHistory.slice(-5);

    if (!Array.isArray(suggestions) || suggestions.length < 1) {
      console.log(`⚠️ Suggestions invalid. Pushing fallback items.`);
      suggestions = ["Start small today 🚀", "Keep me going 💪"];
    }
    if (emotion === "anger") {
        suggestions = ["Vent it out 🗣️", "Music 🎧", "Breathing 🧘"];
    } else {
        if (userMemory.hobbies && userMemory.hobbies.length > 0) {
            let pSuggestions = getPersonalizedSuggestions(userMemory.hobbies);
            if (pSuggestions.length > 0) {
                // If personalized hobbies exist, we can inject one to the context array!
                // Let's rely primarily on AI's contextual string, and append 1 hobby.
                suggestions = [suggestions[0], pSuggestions[0]].filter(Boolean);
            }
        }
        suggestions = suggestions.slice(0, 2);
    }

    const alert = getDistressAlert(risk_level);
    const action = getActionFromEmotion(emotion, risk_level);

    // Save Context History Flow
    chatHistory.push({ role: "user", content: message.trim() });
    chatHistory.push({ role: "assistant", content: reply });

    if (chatHistory.length > 5) {
      chatHistory = chatHistory.slice(-5); // Keep last 5 messages to preserve rolling context cleanly
    }

    return res.status(200).json({
      reply,
      emotion,
      confidence,
      risk_level,
      alert,
      suggestions,
      action,
      insight,
      mood_history: moodHistory
    });
  } catch (error) {
    console.error("🔥 Triggering Controlled Fallback. Reason:", error.message);
    
    // Controlled Fallback
    return res.status(200).json({
      emotion: "neutral",
      confidence: 0.5,
      risk_level: "low",
      reply: "I'm having trouble responding right now. Please try again.",
      suggestions: ["Take a breath", "Try again in a moment", "Wait a few seconds"],
      alert: null,
      action: {
        type: "motivation",
        label: "Stay positive 💡"
      }
    });
  }
});

app.listen(PORT, () => {
  console.log(`\n🧠  Mental Health Chatbot API is running on http://localhost:${PORT}\n`);
});
