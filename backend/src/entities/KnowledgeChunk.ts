import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('kb_chunk')
export class KnowledgeChunk {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ name: 'kb_id', type: 'bigint' })
  kbId!: string

  @Column({ type: 'text' })
  content!: string

  @Column({ name: 'chunk_index', type: 'int', nullable: true })
  chunkIndex!: number | null

  @Column({ type: 'json', nullable: true })
  metadata!: unknown | null

  @Column({ name: 'vector_id', type: 'varchar', length: 100, nullable: true })
  vectorId!: string | null

  @Column({ name: 'create_time', type: 'datetime' })
  createTime!: Date
}
