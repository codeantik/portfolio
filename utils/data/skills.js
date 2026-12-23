export const skillGroups = [
  { title: 'Generative AI', skills: ['OpenAI models', 'Anthropic models', 'AI agents', 'RAG', 'Embeddings', 'Hybrid search', 'Tool calling', 'MCP'] },
  { title: 'AI frameworks', skills: ['LangChain', 'LangGraph', 'Pydantic AI', 'Vercel AI SDK', 'Azure AI Foundry'] },
  { title: 'LLM evaluation', skills: ['DeepEval', 'Phoenix', 'LangSmith'] },
  { title: 'Documents and speech', skills: ['Document parsing', 'OCR', 'Speech-to-text'] },
  { title: 'Languages', skills: ['TypeScript', 'JavaScript', 'Python', 'C++'] },
  { title: 'Frontend', skills: ['React', 'Next.js', 'React Native', 'Vue', 'Tailwind CSS', 'Redux', 'Zustand', 'TanStack Query'] },
  { title: 'Backend', skills: ['Node.js', 'Express', 'Fastify', 'FastAPI', 'REST APIs', 'GraphQL', 'Kong API Gateway', 'Prisma', 'Drizzle'] },
  { title: 'Databases', skills: ['PostgreSQL', 'MongoDB', 'MySQL', 'pgvector', 'FAISS'] },
  { title: 'Cloud and DevOps', skills: ['AWS', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Jenkins', 'Datadog'] },
  { title: 'Developer tools', skills: ['Git', 'Claude Code', 'Codex'] },
];

// `art` picks a drawing in homepage/learning/index.jsx.
export const learningData = [
  { topic: 'Distributed Systems', art: 'orbit', question: 'How does a system stay correct when parts of it fail?' },
  { topic: 'AI System Design', art: 'eye', question: 'What has to surround a model before people can rely on it?' },
  { topic: 'Inference Engineering', art: 'flame', question: 'Where do the milliseconds and the money go when a model answers?' },
  { topic: 'AI Security', art: 'key', question: 'How do you trust an agent that reads untrusted text?' },
];
