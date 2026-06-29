import type { Document } from '@langchain/core/documents'
import { OllamaEmbeddings } from '@langchain/ollama'
import { Milvus } from '@langchain/community/vectorstores/milvus'
import { env } from '../config/env.js'

/**
 * Milvus collection 中的字段名。
 *
 * LangChain 的 Milvus wrapper 会根据第一批文档的 metadata 自动创建字段。
 * 因此这些字段必须保持稳定，后续所有写入的文档都要带上同样的 metadata key。
 */
const VECTOR_PRIMARY_FIELD = 'vectorId'
const VECTOR_TEXT_FIELD = 'content'
const VECTOR_FIELD = 'embedding'

function createEmbeddings() {
  return new OllamaEmbeddings({
    baseUrl: env.ollama.baseUrl,
    model: env.ollama.embeddingModel
  })
}

function createVectorStore() {
  return new Milvus(createEmbeddings(), {
    url: env.milvusAddress,
    collectionName: env.milvusCollection,
    primaryField: VECTOR_PRIMARY_FIELD,
    textField: VECTOR_TEXT_FIELD,
    vectorField: VECTOR_FIELD,
    autoId: false,
    indexCreateOptions: {
      index_type: 'HNSW',
      metric_type: 'COSINE',
      params: {
        M: 8,
        efConstruction: 64
      },
      search_params: {
        ef: 10
      }
    }
  })
}

function buildKbFilter(kbIds?: string[]) {
  const validKbIds = kbIds?.map((id) => id.trim()).filter(Boolean) ?? []
  if (validKbIds.length === 0) return undefined
  return validKbIds.map((id) => `kbId == "${id}"`).join(' or ')
}

/**
 * 将切片后的 LangChain Document 写入 Milvus。
 *
 * 这里会先调用 Ollama 的 bge-m3 生成 embedding，再把文本、向量和 metadata
 * 一起写入 Milvus。vectorIds 是我们自己生成的主键，用来把 Milvus 记录和
 * MySQL 的 kb_chunk 记录稳定关联起来。
 */
export async function addDocuments(docs: Document[], vectorIds: string[]) {
  if (docs.length === 0) return
  if (docs.length !== vectorIds.length) {
    throw new Error('docs 和 vectorIds 数量不一致，无法建立 chunk 与向量的对应关系')
  }

  const store = createVectorStore()
  await store.addDocuments(docs, { ids: vectorIds })
}

export async function similaritySearchWithScore(params: {
  query: string
  k: number
  kbIds?: string[]
}) {
  const store = createVectorStore()
  const queryVector = await createEmbeddings().embedQuery(params.query)
  return store.similaritySearchVectorWithScore(queryVector, params.k, buildKbFilter(params.kbIds))
}

/**
 * 删除某个知识库对应的旧向量。
 *
 * 重复上传或点击“重新处理”时，如果不先删除旧向量，同一份文档会在 Milvus
 * 里保留多份相似内容，后续检索会出现重复结果。
 */
export async function deleteByKbId(kbId: string) {
  const store = createVectorStore()
  await store.delete({ filter: `kbId == "${kbId}"` })
}
