import axios from "axios";

async function run() {
  try {
    const res = await axios.get("https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyD_kOqqOCax3S49BZFmhkuihTguXuiG-t4");
    const validModels = res.data.models
      .filter(m => m.supportedGenerationMethods.includes("generateContent"))
      .map(m => m.name);
    console.log(validModels);
  } catch(e) {
    console.error(e.response ? e.response.data : e.message);
  }
}
run();
