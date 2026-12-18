// HireSense API + web app.  npm start  ->  http://localhost:3000
const path = require("path");
const fs = require("fs");
const express = require("express");
const multer = require("multer");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const pdf = require("pdf-parse/lib/pdf-parse.js");
const mammoth = require("mammoth");
const { analyze } = require("./analyzer");

const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";
const HISTORY = path.join(__dirname, "..", "data", "history.json");

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 60 }));
app.use(express.static(path.join(__dirname, "..", "public")));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

async function fileToText(file) {
  const name = file.originalname.toLowerCase();
  if (name.endsWith(".pdf")) return (await pdf(file.buffer)).text;
  if (name.endsWith(".docx")) return (await mammoth.extractRawText({ buffer: file.buffer })).value;
  if (name.endsWith(".txt") || name.endsWith(".md")) return file.buffer.toString("utf8");
  const e = new Error("Upload a PDF, DOCX or TXT resume"); e.status = 400; throw e;
}

const readHistory = () => { try { return JSON.parse(fs.readFileSync(HISTORY, "utf8")); } catch { return []; } };
function saveHistory(entry) {
  const h = [entry, ...readHistory()].slice(0, 50);
  fs.mkdirSync(path.dirname(HISTORY), { recursive: true });
  fs.writeFileSync(HISTORY, JSON.stringify(h, null, 2));
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.post("/api/analyze", upload.single("resume"), async (req, res, next) => {
  try {
    const resume = req.file ? await fileToText(req.file) : String(req.body.resumeText || "");
    const jd = String(req.body.jd || "");
    if (resume.trim().length < 50) return res.status(400).json({ error: "Resume text is too short or could not be read." });
    const result = analyze(resume, jd);
    saveHistory({ at: new Date().toISOString(), file: req.file?.originalname || "pasted text",
      jdTitle: jd.split("\n").find(l => l.trim())?.slice(0, 80) || "(no job description)", overall: result.overall });
    res.json({ ...result, resumeText: resume.slice(0, 20000) });
  } catch (e) { next(e); }
});

// Optional AI rewrite: uses a local Ollama model when it is running; the core analysis never needs it.
app.post("/api/improve", async (req, res) => {
  const { bullet = "", jd = "" } = req.body || {};
  if (!bullet.trim()) return res.status(400).json({ error: "Send a resume bullet to improve." });
  const prompt = `Rewrite this resume bullet for an ATS. Start with a strong action verb, keep it truthful, one line, add a measurable result placeholder like [X%] only if none is given.\nJob description keywords: ${jd.slice(0, 1500)}\nBullet: ${bullet}\nReturn only the rewritten bullet.`;
  try {
    const r = await fetch(`${OLLAMA_URL}/api/generate`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false, options: { temperature: 0.3 } }), signal: AbortSignal.timeout(90_000) });
    if (!r.ok) throw new Error(`Ollama answered ${r.status}`);
    res.json({ improved: (await r.json()).response.trim(), model: OLLAMA_MODEL });
  } catch (e) {
    res.status(503).json({ error: `AI rewrite needs Ollama running (${e.message}). Install from ollama.com and run: ollama pull ${OLLAMA_MODEL}` });
  }
});

app.get("/api/history", (_req, res) => res.json(readHistory()));

app.use((err, _req, res, _next) => res.status(err.status || 500).json({ error: err.message || "Server error" }));

if (require.main === module) app.listen(PORT, () => console.log(`HireSense running on http://localhost:${PORT}`));
module.exports = app;
