import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('qa_conversation')
export class Conversation {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ name: 'user_id', type: 'bigint' })
  userId!: string

  @Column({ type: 'varchar', length: 200, nullable: true })
  title!: string | null

  @Column({ name: 'kb_ids', type: 'json', nullable: true })
  kbIds!: unknown | null

  @Column({ name: 'message_count', type: 'int', default: 0 })
  messageCount!: number

  @Column({ name: 'last_active', type: 'datetime', nullable: true })
  lastActive!: Date | null

  @Column({ name: 'create_time', type: 'datetime' })
  createTime!: Date

  @Column({ name: 'update_time', type: 'datetime' })
  updateTime!: Date

  @Column({ type: 'tinyint', default: 0 })
  deleted!: number
}
