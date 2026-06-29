import { AppDataSource } from '../config/data-source.js'
import { Conversation } from '../entities/Conversation.js'
import { KnowledgeBase } from '../entities/KnowledgeBase.js'
import { McpTool } from '../entities/McpTool.js'
import { Message } from '../entities/Message.js'
import { User } from '../entities/User.js'

export async function getDashboardStats() {
  const userRepo = AppDataSource.getRepository(User)
  const conversationRepo = AppDataSource.getRepository(Conversation)
  const messageRepo = AppDataSource.getRepository(Message)
  const knowledgeRepo = AppDataSource.getRepository(KnowledgeBase)

  const [totalUsers, totalConversations, totalMessages, totalKnowledge] = await Promise.all([
    userRepo.countBy({ deleted: 0 }),
    conversationRepo.countBy({ deleted: 0 }),
    messageRepo.count(),
    knowledgeRepo.countBy({ deleted: 0 })
  ])

  return {
    totalUsers,
    totalConversations,
    totalMessages,
    totalKnowledge,
    periodMessages: totalMessages,
    dailyTrend: [],
    categoryDistribution: [],
    fallbackStats: { total: totalMessages, fallback: 0, normal: totalMessages, fallbackRate: '0%' },
    userRoleDistribution: [],
    feedbackStats: { useful: 0, useless: 0, satisfactionRate: '0%' },
    knowledgeStatusStats: [],
    hotKeywords: []
  }
}

export async function getOverviewStats() {
  const [totalUsers, totalConversations, totalQuestions, totalKb] = await Promise.all([
    AppDataSource.getRepository(User).countBy({ deleted: 0 }),
    AppDataSource.getRepository(Conversation).countBy({ deleted: 0 }),
    AppDataSource.getRepository(Message).countBy({ role: 'user' }),
    AppDataSource.getRepository(KnowledgeBase).countBy({ deleted: 0 })
  ])

  return { totalQuestions, totalKb, totalUsers, totalConversations, todayQuestions: 0 }
}

export async function getToolDistribution() {
  const records = await AppDataSource.getRepository(McpTool).find()
  const total = records.reduce((sum, item) => sum + Number(item.callCount), 0)

  return records.map((item) => ({
    toolName: item.name,
    callCount: Number(item.callCount),
    percentage: total ? Number(((Number(item.callCount) / total) * 100).toFixed(2)) : 0,
    status: item.status
  }))
}

export async function getResponseTimeStats() {
  const rows = await AppDataSource.getRepository(Message)
    .createQueryBuilder('message')
    .select('AVG(message.response_time)', 'avg')
    .addSelect('MIN(message.response_time)', 'min')
    .addSelect('MAX(message.response_time)', 'max')
    .addSelect('COUNT(message.response_time)', 'count')
    .where('message.response_time IS NOT NULL')
    .getRawOne<{ avg: string | null; min: string | null; max: string | null; count: string | null }>()

  return {
    avgResponseTimeMs: Number(rows?.avg ?? 0),
    minResponseTimeMs: Number(rows?.min ?? 0),
    maxResponseTimeMs: Number(rows?.max ?? 0),
    sampleCount: Number(rows?.count ?? 0),
    dailyTrend: []
  }
}
