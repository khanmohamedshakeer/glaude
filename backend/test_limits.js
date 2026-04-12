import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;
const modelsToTest = ['gemini-2.0-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview', 'gemma-3-4b-it'];

async function testLimit() {
  for (const model of modelsToTest) {
    try {
      await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`, {
          contents: [{ parts: [{ text: "Hello" }] }]
      });
      console.log(`✅ SUCCESS: ${model} works currently without rate limits!`);
      // We found one, let's break
      break;
    } catch (err) {
      console.log(`❌ FAILED: ${model} - ${err.response?.status} - ${err.response?.data?.error?.message}`);
    }
  }
}
testLimit();
