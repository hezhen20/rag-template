import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('sys_user')
export class User {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ type: 'varchar', length: 50 })
  username!: string

  @Column({ type: 'varchar', length: 255 })
  password!: string

  @Column({ type: 'varchar', length: 100, nullable: true })
  nickname!: string | null

  @Column({ type: 'varchar', length: 32, nullable: true })
  phone!: string | null

  @Column({ type: 'varchar', length: 500, nullable: true })
  avatar!: string | null

  @Column({ type: 'varchar', length: 20, default: 'user' })
  role!: string

  @Column({ type: 'json', nullable: true })
  preference!: unknown | null

  @Column({ type: 'tinyint', default: 1 })
  status!: number

  @Column({ name: 'last_login', type: 'datetime', nullable: true })
  lastLogin!: Date | null

  @Column({ name: 'create_time', type: 'datetime' })
  createTime!: Date

  @Column({ name: 'update_time', type: 'datetime' })
  updateTime!: Date

  @Column({ type: 'tinyint', default: 0 })
  deleted!: number
}
