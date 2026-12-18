const test = require("node:test");
const assert = require("node:assert");
const app = require("../src/server");

test("POST /api/analyze returns a score for pasted text", async () => {
  const srv = app.listen(0);
  const port = srv.address().port;
  const fd = new FormData();
  fd.append("resumeText", "John | john@x.com | +91 90000 00000\nSKILLS\nJava, SQL, React\nEDUCATION\nB.E. 2025\nPROJECTS\n• Built a React app");
  fd.append("jd", "Java developer with Spring Boot and SQL");
  const r = await fetch(`http://127.0.0.1:${port}/api/analyze`, { method: "POST", body: fd });
  const d = await r.json();
  srv.close();
  assert.strictEqual(r.status, 200);
  assert.ok(d.match.have.includes("Java") && d.match.missing.includes("Spring Boot"));
});

test("rejects empty resume", async () => {
  const srv = app.listen(0);
  const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/analyze`, { method: "POST", body: new FormData() });
  srv.close();
  assert.strictEqual(r.status, 400);
});
