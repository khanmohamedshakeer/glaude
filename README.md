# AI Mental Health Chatbot: "Glaude" 🧠

A personalized, empathetic AI companion designed to support mental well-being through conversational AI and Cognitive Behavioral Therapy (CBT) techniques.

## 🚀 Features
- **Personalized Onboarding**: Remembers your name and hobbies for tailored advice.
- **Context-Aware Empathy**: Acknowledges your specific situation before providing guidance.
- **Interactive Support**:
  - 🗣️ **Vent**: A safe space to let it all out.
  - 🎧 **Music**: Personalized hobby-based activity suggestions.
  - 🧘 **Breathing**: Interactive guided breathing exercises directly in the chat.
- **Dynamic Suggestions**: Context-specific button labels that feel like natural replies.
- **Multi-API Key Rotation**: Automatic rotation between multiple Gemini API keys to ensure high availability.
- **Privacy First**: All personalization data (name, hobbies) is stored locally in your browser (`localStorage`).

## 📁 Project Structure
```text
project-root/
│
├── backend/            # Express.js Server & AI Logic
│   ├── server.js       # Core backend engine
│   ├── package.json    # Backend dependencies
│   └── .env            # API Keys (not committed)
│
├── frontend/           # Vanilla JS/CSS/HTML Frontend
│   ├── index.html      # Main UI
│   ├── style.css       # Modern, premium styling
│   └── script.js       # Frontend state & interaction logic
│
└── README.md
```

## 🛠️ Setup Instructions

### 1. Backend Setup
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` folder and add your Gemini API keys:
   ```env
   GEMINI_API_KEY_1=your_key_here
   GEMINI_API_KEY_2=your_second_key_here
   GEMINI_API_KEY_3=your_third_key_here
   ```
4. Start the server:
   ```bash
   node server.js
   ```

### 2. Frontend Setup
The frontend is served statically by the backend server. Once the server is running, visit:
`http://localhost:5000`

## 🛡️ Technologies Used
- **Backend**: Node.js, Express.js, Axios, Dotenv
- **AI**: Google Gemini API (1.5-flash / 2.5-flash)
- **Frontend**: HTML5, Vanilla CSS3, Javascript (ES6+)

---
*Created with ❤️ for mental health awareness.*
