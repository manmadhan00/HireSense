const test = require("node:test");
const assert = require("node:assert");
const { analyze, tfidfCosine } = require("../src/analyzer");
const { extractSkills } = require("../src/skills");

const RESUME = `Jane Doe | jane@mail.com | +91 98765 43210 | linkedin.com/in/jane | github.com/jane
SUMMARY
AI engineer building LLM agents.
TECHNICAL SKILLS
Python, FastAPI, React, Docker, SQL, RAG, Git
PROJECTS
• Built a multi-agent RAG platform serving 200 users with 95% answer accuracy
• Engineered a FastAPI backend that cut latency 40%
• Developed a React dashboard and deployed it with Docker
• Automated tests and improved coverage by 30%
• Designed SQL analytics
EDUCATION
B.Tech AI & DS, 2026
ACHIEVEMENTS
First prize, project expo`;
const JD = `We need an AI Engineer with Python, FastAPI, LangChain, RAG, Docker, Kubernetes and AWS experience to build AI agents.`;

test("skill extraction avoids false matches", () => {
  assert.deepStrictEqual(extractSkills("Node.js and ASP.NET with C#").sort(), ["ASP.NET", "C#", "Node.js"].sort());
  assert.ok(!extractSkills("excellent rest of the team").includes("Excel"));
});

test("job match finds present and missing skills", () => {
  const r = analyze(RESUME, JD);
  assert.ok(r.match.have.includes("Python") && r.match.have.includes("RAG"));
  assert.ok(r.match.missing.includes("Kubernetes") && r.match.missing.includes("AWS"));
  assert.ok(r.overall > 0 && r.overall <= 100);
});

test("ATS checks pass on a well-formed resume", () => {
  const r = analyze(RESUME);
  const failed = r.ats.checks.filter(c => !c.pass).map(c => c.id);
  assert.ok(!failed.includes("email") && !failed.includes("metrics") && !failed.includes("sec_projects"), failed.join());
  assert.strictEqual(r.match, null);
});

test("tf-idf similarity is higher for related text", () => {
  assert.ok(tfidfCosine("python fastapi rag agents", "rag agents in python") > tfidfCosine("python fastapi", "baking bread recipes"));
});
