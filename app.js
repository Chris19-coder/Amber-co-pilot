// 🎙️ AI Copilot - One File Version
// Features: Upload audio → Transcribe → Translate to Kiswahili → Open in browser

import express from "express";
import fileUpload from "express-fileupload";
import fs from "fs";
import open from "open";
import OpenAI from "openai";

const app = express();
const PORT = 5000;

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "YOUR_API_KEY_HERE",
});

// Middleware
app.use(fileUpload());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Upload form
app.get("/", (req, res) => {
  res.send(`
    <h2>🎙️ AI Copilot: News Transcriber & Translator</h2>
    <form action="/process" method="post" enctype="multipart/form-data">
      <input type="file" name="audio" accept="audio/*" required />
      <button type="submit">Upload & Process</button>
    </form>
  `);
});

// Process audio
app.post("/process", async (req, res) => {
  if (!req.files || !req.files.audio) {
    return res.status(400).send("No audio uploaded!");
  }

  const audioFile = req.files.audio;
  const filePath = "./temp_audio.mp3";
  await audioFile.mv(filePath);

  try {
    // 1. Transcribe
    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: "whisper-1",
    });

    const originalText = transcription.text;

    // 2. Translate
    const translation = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Translate the following text into Kiswahili only." },
        { role: "user", content: originalText },
      ],
    });

    const kiswahili = translation.choices[0].message.content;

    // 3. Serve results
    res.send(`
      <h2>✅ Transcription & Translation</h2>
      <h3>Original:</h3>
      <p>${originalText}</p>
      <h3>Kiswahili:</h3>
      <p>${kiswahili}</p>
      <button onclick="navigator.clipboard.writeText('${kiswahili.replace(/'/g, "\\'")}')">Copy Kiswahili</button>
    `);

    fs.unlinkSync(filePath); // cleanup
  } catch (err) {
    console.error(err);
    res.status(500).send("Error processing audio");
  }
});

// Start
app.listen(PORT, () => {
  console.log(`Copilot running at http://localhost:${PORT}`);
  open(`http://localhost:${PORT}`);
});
