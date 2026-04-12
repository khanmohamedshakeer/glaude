import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

async function getSupportedModels() {
    console.log("Checking supported models for provided API Key...");
    try {
        const res = await axios.get(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`);
        const models = res.data.models.filter(m => m.supportedGenerationMethods.includes("generateContent"));
        console.log("✅ Models supported for generateContent:");
        models.forEach(m => console.log(` - ${m.name.replace('models/', '')}: ${m.displayName}`));
    } catch(err) {
        console.error("❌ Error fetching models:", err.response?.data || err.message);
    }
}
getSupportedModels();
