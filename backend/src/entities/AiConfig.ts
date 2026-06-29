import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('sys_ai_config')
export class AiConfig {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ name: 'config_key', type: 'varchar', length: 64 })
  configKey!: string

  @Column({ name: 'config_value', type: 'varchar', length: 512 })
  configValue!: string

  @Column({ name: 'value_type', type: 'varchar', length: 16 })
  valueType!: string

  @Column({ name: 'group_name', type: 'varchar', length: 32 })
  groupName!: string

  @Column({ type: 'varchar', length: 64 })
  label!: string

  @Column({ type: 'varchar', length: 256, nullable: true })
  description!: string | null

  @Column({ name: 'default_value', type: 'varchar', length: 512 })
  defaultValue!: string

  @Column({ name: 'min_value', type: 'varchar', length: 64, nullable: true })
  minValue!: string | null

  @Column({ name: 'max_value', type: 'varchar', length: 64, nullable: true })
  maxValue!: string | null

  @Column({ name: 'create_time', type: 'datetime' })
  createTime!: Date

  @Column({ name: 'update_time', type: 'datetime' })
  updateTime!: Date

  @Column({ type: 'tinyint', default: 0 })
  deleted!: number
}
