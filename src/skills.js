// Skill taxonomy: canonical name -> aliases. Used to extract skills from resumes and job descriptions.
const SKILLS = {
  // languages
  "Python": ["python"], "Java": ["java"], "C#": ["c#", "csharp", "c sharp"], "C++": ["c++", "cpp"], "C": ["c language", "c programming", "c"],
  "JavaScript": ["javascript", "js", "es6"], "TypeScript": ["typescript"], "Go": ["golang"], "Kotlin": ["kotlin"], "SQL": ["sql"],
  "R": ["r programming"], "Bash": ["bash", "shell scripting"],
  // web
  "HTML": ["html", "html5"], "CSS": ["css", "css3"], "React": ["react", "react.js", "reactjs"], "Angular": ["angular"], "Vue": ["vue", "vue.js"],
  "Next.js": ["next.js", "nextjs"], "Node.js": ["node.js", "nodejs", "node"], "Express.js": ["express", "express.js"],
  "ASP.NET": ["asp.net", "asp.net mvc", "asp.net core", ".net core", ".net"], "Bootstrap": ["bootstrap"], "Tailwind CSS": ["tailwind"],
  "REST API": ["rest api", "rest apis", "restful", "web api"], "GraphQL": ["graphql"], "FastAPI": ["fastapi"], "Django": ["django"], "Flask": ["flask"],
  "Spring Boot": ["spring boot"],
  // data
  "MySQL": ["mysql"], "SQL Server": ["sql server", "mssql"], "PostgreSQL": ["postgresql", "postgres"], "MongoDB": ["mongodb", "mongo"],
  "Redis": ["redis"], "SQLite": ["sqlite"], "Pandas": ["pandas"], "NumPy": ["numpy"], "Power BI": ["power bi"], "Excel": ["excel"],
  // AI / ML
  "Machine Learning": ["machine learning", "ml"], "Deep Learning": ["deep learning"], "NLP": ["nlp", "natural language processing"],
  "Computer Vision": ["computer vision", "opencv"], "TensorFlow": ["tensorflow"], "PyTorch": ["pytorch"], "Scikit-learn": ["scikit-learn", "sklearn"],
  "LLM": ["llm", "llms", "large language model", "large language models"], "Generative AI": ["generative ai", "genai", "gen ai"],
  "RAG": ["rag", "retrieval augmented generation", "retrieval-augmented generation"], "AI Agents": ["ai agent", "ai agents", "agentic", "multi-agent", "autonomous agents"],
  "LangChain": ["langchain"], "LlamaIndex": ["llamaindex"], "Prompt Engineering": ["prompt engineering"], "OpenAI API": ["openai", "gpt-4", "chatgpt api"],
  "Ollama": ["ollama"], "Hugging Face": ["hugging face", "huggingface", "transformers"], "Vector Database": ["vector database", "faiss", "chroma", "pinecone"],
  // cloud & devops
  "Git": ["git"], "GitHub": ["github"], "Docker": ["docker"], "Kubernetes": ["kubernetes", "k8s"], "AWS": ["aws", "amazon web services"],
  "Azure": ["azure"], "GCP": ["gcp", "google cloud"], "CI/CD": ["ci/cd", "github actions", "jenkins"], "Linux": ["linux"],
  // practices
  "Data Structures": ["data structures", "dsa"], "Algorithms": ["algorithms"], "OOP": ["oop", "object oriented", "object-oriented"],
  "Microservices": ["microservices"], "Unit Testing": ["unit testing", "pytest", "jest", "junit", "xunit"], "Agile": ["agile", "scrum"],
  "IoT": ["iot", "internet of things", "esp32", "arduino"], "System Design": ["system design"]
};

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERNS = Object.entries(SKILLS).map(([name, aliases]) => ({
  name,
  re: new RegExp(aliases.map(a => `(?<![a-z0-9.])${esc(a)}(?![a-z0-9#+])`).join("|"), "i")
}));

function extractSkills(text) {
  const t = " " + text.toLowerCase() + " ";
  return PATTERNS.filter(p => p.re.test(t)).map(p => p.name);
}

module.exports = { SKILLS, extractSkills };
