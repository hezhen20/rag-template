import dotenv from 'dotenv'

dotenv.config()

export const env = {
  appPort: Number(process.env.APP_PORT ?? 3011),
  jwtSecret: process.env.JWT_SECRET ?? 'docmind-local-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  mysql: {
    host: process.env.MYSQL_HOST ?? '127.0.0.1',
    port: Number(process.env.MYSQL_PORT ?? 3307),
    username: process.env.MYSQL_USER ?? 'docmind',
    password: process.env.MYSQL_PASSWORD ?? 'docmind',
    database: process.env.MYSQL_DATABASE ?? 'docmind'
  },
  redisUrl: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379',
  minio: {
    endpoint: process.env.MINIO_ENDPOINT ?? '127.0.0.1',
    port: Number(process.env.MINIO_PORT ?? 9100)
  },
  milvusAddress: process.env.MILVUS_ADDRESS ?? '127.0.0.1:19530',
  milvusCollection: process.env.MILVUS_COLLECTION ?? 'docmind_kb_chunks',
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434',
    embeddingModel: process.env.OLLAMA_EMBEDDING_MODEL ?? 'bge-m3'
  },
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY ?? '',
    baseUrl: process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com',
    model: process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-flash',
    temperature: Number(process.env.DEEPSEEK_TEMPERATURE ?? 0.3),
    maxTokens: Number(process.env.DEEPSEEK_MAX_TOKENS ?? 2048),
    timeoutMs: Number(process.env.DEEPSEEK_TIMEOUT_MS ?? 120000)
  },
  document: {
    chunkSize: Number(process.env.DOCUMENT_CHUNK_SIZE ?? 1000),
    chunkOverlap: Number(process.env.DOCUMENT_CHUNK_OVERLAP ?? 150)
  },
  rag: {
    topK: Number(process.env.RAG_TOP_K ?? 6),
    candidateK: Number(process.env.RAG_CANDIDATE_K ?? 12),
    scoreThreshold: Number(process.env.RAG_SCORE_THRESHOLD ?? 0),
    maxContextChars: Number(process.env.RAG_MAX_CONTEXT_CHARS ?? 8000)
  }
}
