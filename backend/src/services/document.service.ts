import path from 'node:path'
import type { Document } from '@langchain/core/documents'
import { TextLoader } from '@langchain/classic/document_loaders/fs/text'
import { MarkdownTextSplitter, RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import { AppDataSource } from '../config/data-source.js'
import { env } from '../config/env.js'
import { KnowledgeBase } from '../entities/KnowledgeBase.js'
import { deleteChunksByKbId, saveChunks, updateChunkVectorIds } from './kb-chunk.service.js'
import { addDocuments, deleteByKbId } from './vector-store.service.js'

const knowledgeRepo = () => AppDataSource.getRepository(KnowledgeBase)

export interface ProcessDocumentFile {
  path: string
  originalname: string
  mimetype?: string
}

function createSplitter(fileType: string | null) {
  const options = {
    chunkSize: env.document.chunkSize,
    chunkOverlap: env.document.chunkOverlap
  }

  // Markdown 文档通常有标题层级，MarkdownTextSplitter 会优先尊重 Markdown 结构。
  if (fileType === 'md' || fileType === 'markdown') {
    return new MarkdownTextSplitter(options)
  }

  // 其他纯文本类文件用递归字符切分器。它会按段落、换行、空格等层级逐步切分，
  // 比固定长度截断更容易保留上下文。
  return new RecursiveCharacterTextSplitter(options)
}

function normalizeMetadataValue(value: unknown) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
  return JSON.stringify(value)
}

function buildVectorId(kbId: string, chunkId: string) {
  return `kb-${kbId}-chunk-${chunkId}`
}

async function markProcessing(kbId: string) {
  await knowledgeRepo().update(kbId, {
    status: 'processing',
    errorMsg: null,
    chunkCount: 0
  })
}

async function markReady(kbId: string, chunkCount: number) {
  await knowledgeRepo().update(kbId, {
    status: 'ready',
    errorMsg: null,
    chunkCount
  })
}

async function markError(kbId: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  await knowledgeRepo().update(kbId, {
    status: 'error',
    errorMsg: message
  })
}

/**
 * 处理一份已上传的知识库文件。
 *
 * 当前阶段只完成“上传后的入库准备工作”：解析文件、切片、保存切片、
 * 调用 Ollama 生成 embedding，并把向量写入 Milvus。问答检索链路先不在这里做。
 */
export async function processDocument(kb: KnowledgeBase, file: ProcessDocumentFile) {
  const kbId = kb.id

  try {
    await markProcessing(kbId)

    // 重新处理同一份文档时，先清理旧 chunk 和旧向量，保证数据库状态只有一份最新结果。
    await deleteChunksByKbId(kbId)
    await deleteByKbId(kbId).catch((error) => {
      // 第一次处理时 Milvus collection 可能还不存在；这种情况不应该阻断首次入库。
      if (error instanceof Error && error.message.includes('Collection not found')) return
      throw error
    })

    // TextLoader 会把磁盘文件读成 LangChain Document。
    // Document 的 pageContent 是正文，metadata 是来源文件路径等附加信息。
    const loader = new TextLoader(file.path)
    const docs = await loader.load()
    if (docs.length === 0) {
      throw new Error('文档解析结果为空，无法生成切片')
    }

    const splitter = createSplitter(kb.fileType)
    const splitDocs = await splitter.splitDocuments(
      docs.map((doc) => ({
        ...doc,
        metadata: {
          source: file.path,
          fileName: file.originalname,
          kbId
        }
      }))
    )

    if (splitDocs.length === 0) {
      throw new Error('文档切片结果为空，无法写入知识库')
    }

    const savedChunks = await saveChunks(
      splitDocs.map((doc, index) => ({
        kbId,
        content: doc.pageContent,
        chunkIndex: index,
        metadata: {
          source: file.path,
          fileName: file.originalname,
          kbId,
          chunkIndex: index,
          loaderSource: normalizeMetadataValue(doc.metadata.source)
        }
      }))
    )

    const vectorIds = savedChunks.map((chunk) => buildVectorId(kbId, chunk.id))
    const vectorDocs: Document[] = splitDocs.map((doc, index) => ({
      pageContent: doc.pageContent,
      metadata: {
        vectorId: vectorIds[index],
        kbId,
        chunkId: savedChunks[index].id,
        chunkIndex: index,
        source: file.path,
        fileName: file.originalname
      }
    }))

    await addDocuments(vectorDocs, vectorIds)
    await updateChunkVectorIds(savedChunks, vectorIds)
    await markReady(kbId, savedChunks.length)
  } catch (error) {
    await markError(kbId, error)
    throw error
  }
}

/**
 * 根据知识库记录反推出文件在磁盘上的真实路径。
 *
 * 数据库里保存的是给前端访问用的 URL，如 /uploads/knowledge/xxx.md；
 * 文档处理服务需要的是后端进程可读取的本地路径。
 */
export function resolveKnowledgeFilePath(kb: KnowledgeBase) {
  if (!kb.fileUrl) throw new Error('知识库缺少 fileUrl，无法定位上传文件')
  return path.resolve(process.cwd(), kb.fileUrl.replace(/^\//, ''))
}
