import axios from "axios";

async function checkModel(model) {
  try {
    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=AIzaSyD_kOqqOCax3S49BZFmhkuihTguXuiG-t4`,
      { contents: [{ parts: [{ text: "hi" }] }] }
    );
    console.log(`✅ SUCCESS: ${model}`);
    return true;
  } catch (err) {
    if (err.response) {
       console.log(`❌ FAILED: ${model} - ${err.response.status} ${err.response.data.error?.message}`);
    } else {
       console.log(`❌ FAILED: ${model} - ${err.message}`);
    }
    return false;
  }
}

async function run() {
  const models = [
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite-preview-02-05",
    "gemini-2.0-flash-lite",
    "gemini-1.5-flash",
    "gemini-flash-latest"
  ];
  for (const m of models) {
    await checkModel(m);
  }
}
run();
