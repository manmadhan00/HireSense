# 🎯 HireSense — AI-Powered ATS Resume Analyzer

![CI](https://github.com/manmadhan00/HireSense/actions/workflows/ci.yml/badge.svg) ![Node](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white) ![License](https://img.shields.io/badge/license-MIT-blue)

![HireSense](docs/dashboard.jpg)

Full-stack web app that reads a resume (PDF / DOCX / TXT), compares it with a job description and shows **exactly how an Applicant Tracking System will score it**, plus the fixes that raise the score.

## Features
- **Resume parsing**: PDF (pdf-parse), DOCX (mammoth) and plain text.
- **Skill intelligence**: a taxonomy of 90+ skills with aliases (e.g. `nodejs` → Node.js, `sklearn` → Scikit-learn). Regex guards stop false hits like "Excel" inside "excellent".
- **Job match score**: weighted mix of skill coverage (60%), TF-IDF cosine similarity between the resume and the job description (25%) and ATS readiness (15%).
- **ATS readiness checklist**: 15 weighted checks covering contact details, LinkedIn/GitHub, standard section headings, action verbs, quantified impact, length, bullets and first-person pronouns.
- **Actionable fixes**: missing skills, missing job keywords, ranked suggestions.
- **AI bullet rewrite (optional)**: a local LLM through Ollama rewrites a bullet for the job. The core analysis needs no AI service or API key.
- **History** of recent analyses, **security** with Helmet, rate limiting and upload size limits.
- **Tests**: Node's built-in test runner (unit + API).

## Run (Windows)
1. Install Node.js 18+ from nodejs.org.
2. Double-click **`run.bat`**. It runs `npm install` and opens http://localhost:3000.

Or: `npm install && npm start` · Docker: `docker build -t hiresense . && docker run -p 3000:3000 hiresense`

Optional AI rewrite: install Ollama and run `ollama pull qwen2.5:7b`.

## API
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/analyze` | multipart: `resume` file or `resumeText`, `jd` | overall score, verdict, ATS checks, matched/missing skills, suggestions |
| POST | `/api/improve` | JSON `{ bullet, jd }` | AI-rewritten bullet (needs Ollama) |
| GET | `/api/history` | – | last 50 analyses |

## Structure
```
src/server.js     Express API, upload handling, security middleware
src/analyzer.js   TF-IDF similarity, scoring model, ATS checks
src/skills.js     skill taxonomy + extractor
public/index.html single-page UI (score ring, skill chips, checklist)
test/             node:test suites
```

## Real-world result
Run on the author's own resume against an *AI Software Engineer* job description: the original resume scored **46/100** (12 required skills missing, no quantified results). After applying HireSense's fixes the rewritten resume scored **74/100**, with skill coverage going from 20% to 67%.

## Tech
Node.js · Express · Multer · pdf-parse · Mammoth · Helmet · TF-IDF / cosine similarity · Ollama · HTML/CSS/JS · Docker
