// Resume <-> Job Description analysis: skill coverage, TF-IDF similarity and ATS-readiness checks.
const { extractSkills } = require("./skills");

const STOP = new Set(("a an the and or of to in on for is are was were be been by with as at from that this it its into your you our we " +
  "will can should must have has had not but if then than so such who what when where which while about over under per via etc " +
  "i me my he she they them their his her years year experience work working role team strong good ability knowledge").split(" "));

const tokenize = text => (text.toLowerCase().match(/[a-z][a-z0-9+#.]*[a-z0-9+#]|[a-z]/g) || []).filter(w => !STOP.has(w) && w.length > 1);

function tfidfCosine(a, b) {
  const docs = [tokenize(a), tokenize(b)];
  const df = new Map();
  docs.forEach(d => new Set(d).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
  const vec = d => {
    const tf = new Map();
    d.forEach(w => tf.set(w, (tf.get(w) || 0) + 1));
    const v = new Map();
    tf.forEach((c, w) => v.set(w, (1 + Math.log(c)) * (1 + Math.log(3 / (1 + df.get(w))))));
    return v;
  };
  const [va, vb] = docs.map(vec);
  let dot = 0, na = 0, nb = 0;
  va.forEach((x, w) => { na += x * x; if (vb.has(w)) dot += x * vb.get(w); });
  vb.forEach(x => { nb += x * x; });
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

function topKeywords(text, n = 25) {
  const c = new Map();
  tokenize(text).forEach(w => c.set(w, (c.get(w) || 0) + 1));
  return [...c.entries()].sort((x, y) => y[1] - x[1]).slice(0, n).map(([w]) => w);
}

// A section counts only when its name stands as a heading line (not just a word inside a sentence).
const head = words => new RegExp(`^\\s*(${words})\\s*[:\\-–]?\\s*$`, "im");
const SECTIONS = {
  summary: head("professional summary|summary|profile|career objective|objective|about me"),
  skills: head("technical skills|skills|core skills|technologies|tech stack|skills & tools"),
  experience: head("experience|work experience|professional experience|employment|internships?|work history"),
  projects: head("projects|academic projects|key projects|personal projects"),
  education: head("education|academic background|qualifications?"),
  achievements: head("achievements|awards|certifications?|accomplishments|achievements & certifications")
};
const ACTION_VERBS = /\b(built|developed|designed|implemented|engineered|architected|created|led|optimized|automated|deployed|launched|improved|reduced|increased|integrated|delivered|trained|published|analyzed)\b/gi;

function atsChecks(resume) {
  const words = resume.split(/\s+/).filter(Boolean).length;
  const checks = [];
  const add = (id, label, pass, tip, weight = 1) => checks.push({ id, label, pass: !!pass, tip, weight });
  add("email", "Email address present", /[\w.+-]+@[\w-]+\.[\w.]+/.test(resume), "Add a professional email at the top.", 2);
  add("phone", "Phone number present", /(\+?\d[\d\s-]{8,}\d)/.test(resume), "Add a reachable phone number with country code.", 2);
  add("linkedin", "LinkedIn profile", /linkedin\.com\//i.test(resume), "Add your LinkedIn URL.");
  add("github", "GitHub / portfolio link", /(github\.com\/|portfolio|\.dev\b|\.io\b)/i.test(resume), "Link GitHub or a portfolio so recruiters can see your code.");
  for (const [k, re] of Object.entries(SECTIONS))
    add("sec_" + k, `"${k[0].toUpperCase() + k.slice(1)}" section`, re.test(resume), `Add a clear "${k}" heading — ATS parsers look for standard section names.`, k === "skills" || k === "education" ? 2 : 1);
  const verbs = (resume.match(ACTION_VERBS) || []).length;
  add("verbs", "Strong action verbs (5+)", verbs >= 5, `Start bullets with verbs like Built, Engineered, Optimized (found ${verbs}).`);
  const metrics = (resume.match(/\b\d+(\.\d+)?\s?(%|(x|ms|k\+?|users|requests|accuracy|hours|days|records|clients|customers)\b)/gi) || []).length;
  add("metrics", "Quantified impact (3+ numbers)", metrics >= 3, `Show results with numbers: "cut latency 40%", "95% accuracy" (found ${metrics}).`, 2);
  add("length", "Length 350–900 words", words >= 350 && words <= 900, `Your resume has ${words} words; aim for one dense page (350–900).`);
  add("bullets", "Uses bullet points", /^\s*[•\-*▪●]/m.test(resume), "Use short bullet points instead of paragraphs.");
  add("pronouns", "No first-person pronouns", !/\b(I|me|my)\b/.test(resume), 'Drop "I / my" — write "Built…" not "I built…".');
  return { checks, words, verbs, metrics };
}

function analyze(resume, jd = "") {
  const rSkills = extractSkills(resume);
  const ats = atsChecks(resume);
  const atsScore = Math.round(100 * ats.checks.reduce((s, c) => s + (c.pass ? c.weight : 0), 0) / ats.checks.reduce((s, c) => s + c.weight, 0));
  let match = null;
  if (jd.trim()) {
    const jSkills = extractSkills(jd);
    const have = jSkills.filter(s => rSkills.includes(s));
    const missing = jSkills.filter(s => !rSkills.includes(s));
    const coverage = jSkills.length ? have.length / jSkills.length : 0;
    const similarity = tfidfCosine(resume, jd);
    const rTok = new Set(tokenize(resume));
    const jdKeywords = topKeywords(jd, 30).filter(w => !/^\d+$/.test(w));
    const missingKeywords = jdKeywords.filter(w => !rTok.has(w)).slice(0, 12);
    const score = Math.round(100 * (0.6 * coverage + 0.25 * Math.min(1, similarity / 0.35) + 0.15 * (atsScore / 100)));
    match = { score, coverage: Math.round(coverage * 100), similarity: Math.round(similarity * 100), jdSkills: jSkills, have, missing, missingKeywords };
  }
  const overall = match ? Math.round(0.65 * match.score + 0.35 * atsScore) : atsScore;
  const suggestions = [
    ...(match ? match.missing.slice(0, 6).map(s => `Add "${s}" if you have used it — it is in the job description but not in your resume.`) : []),
    ...ats.checks.filter(c => !c.pass).sort((a, b) => b.weight - a.weight).map(c => c.tip)
  ];
  const verdict = overall >= 80 ? "Strong match — ready to apply" : overall >= 60 ? "Good — a few fixes will lift it" : "Needs work before applying";
  return { overall, verdict, atsScore, match, ats, skills: rSkills, suggestions: suggestions.slice(0, 10) };
}

module.exports = { analyze, tfidfCosine, tokenize, atsChecks };
