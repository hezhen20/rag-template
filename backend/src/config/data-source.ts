import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { env } from './env.js'
import { User } from '../entities/User.js'
import { AiConfig } from '../entities/AiConfig.js'
import { KnowledgeBase } from '../entities/KnowledgeBase.js'
import { KnowledgeChunk } from '../entities/KnowledgeChunk.js'
import { Conversation } from '../entities/Conversation.js'
import { Message } from '../entities/Message.js'
import { McpTool } from '../entities/McpTool.js'

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: env.mysql.host,
  port: env.mysql.port,
  username: env.mysql.username,
  password: env.mysql.password,
  database: env.mysql.database,
  charset: 'utf8mb4',
  extra: {
    charset: 'utf8mb4',
    collation: 'utf8mb4_unicode_ci'
  },
  synchronize: false,
  logging: false,
  entities: [User, AiConfig, KnowledgeBase, KnowledgeChunk, Conversation, Message, McpTool]
})
