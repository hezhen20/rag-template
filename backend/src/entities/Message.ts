import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('qa_message')
export class Message {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ name: 'conversation_id', type: 'bigint' })
  conversationId!: string

  @Column({ type: 'varchar', length: 20 })
  role!: 'user' | 'assistant'

  @Column({ type: 'longtext' })
  content!: string

  @Column({ type: 'json', nullable: true })
  sources!: unknown | null

  @Column({ name: 'agent_trace', type: 'json', nullable: true })
  agentTrace!: unknown | null

  @Column({ name: 'mcp_calls', type: 'json', nullable: true })
  mcpCalls!: unknown | null

  @Column({ name: 'reflection_log', type: 'json', nullable: true })
  reflectionLog!: unknown | null

  @Column({ type: 'tinyint', default: 0 })
  feedback!: number

  @Column({ name: 'tokens_used', type: 'int', nullable: true })
  tokensUsed!: number | null

  @Column({ name: 'response_time', type: 'int', nullable: true })
  responseTime!: number | null

  @Column({ name: 'create_time', type: 'datetime' })
  createTime!: Date
}
