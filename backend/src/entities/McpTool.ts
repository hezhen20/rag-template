import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('mcp_tool_registry')
export class McpTool {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ type: 'varchar', length: 100 })
  name!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'varchar', length: 20, default: 'embedded' })
  mode!: string

  @Column({ name: 'call_count', type: 'bigint', default: 0 })
  callCount!: string

  @Column({ name: 'avg_latency_ms', type: 'int', default: 0 })
  avgLatencyMs!: number

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status!: string

  @Column({ name: 'create_time', type: 'datetime' })
  createTime!: Date

  @Column({ name: 'update_time', type: 'datetime' })
  updateTime!: Date
}
