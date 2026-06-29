import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('kb_knowledge_base')
export class KnowledgeBase {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ type: 'varchar', length: 200 })
  name!: string

  @Column({ type: 'varchar', length: 50, nullable: true })
  category!: string | null

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ name: 'file_url', type: 'varchar', length: 500, nullable: true })
  fileUrl!: string | null

  @Column({ name: 'file_type', type: 'varchar', length: 10, nullable: true })
  fileType!: string | null

  @Column({ name: 'file_size', type: 'bigint', nullable: true })
  fileSize!: string | null

  @Column({ name: 'chunk_count', type: 'int', default: 0 })
  chunkCount!: number

  @Column({ type: 'varchar', length: 20, default: 'uploading' })
  status!: string

  @Column({ name: 'error_msg', type: 'text', nullable: true })
  errorMsg!: string | null

  @Column({ name: 'user_id', type: 'bigint' })
  userId!: string

  @Column({ name: 'create_time', type: 'datetime' })
  createTime!: Date

  @Column({ name: 'update_time', type: 'datetime' })
  updateTime!: Date

  @Column({ type: 'tinyint', default: 0 })
  deleted!: number
}
