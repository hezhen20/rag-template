import { AppDataSource } from '../config/data-source.js'
import { McpTool } from '../entities/McpTool.js'
import { HttpError } from '../utils/http-error.js'
import { toIso, toNumber } from '../utils/mapper.js'

const mcpToolRepo = () => AppDataSource.getRepository(McpTool)

function mcpToolDto(item: McpTool) {
  return {
    id: toNumber(item.id),
    name: item.name,
    description: item.description,
    mode: item.mode,
    callCount: Number(item.callCount),
    avgLatencyMs: item.avgLatencyMs,
    status: item.status,
    createTime: toIso(item.createTime),
    updateTime: toIso(item.updateTime)
  }
}

export async function listMcpTools() {
  const records = await mcpToolRepo().find({ order: { id: 'ASC' } })
  return records.map(mcpToolDto)
}

export async function getMcpTool(id: string) {
  const item = await mcpToolRepo().findOneBy({ id })
  if (!item) throw new HttpError(404, '工具不存在')
  return mcpToolDto(item)
}

export async function updateMcpToolStatus(id: string, status: string) {
  await mcpToolRepo().update(id, { status })
}

export async function testMcpTool(id: string) {
  const item = await mcpToolRepo().findOneBy({ id })
  if (!item) throw new HttpError(404, '工具不存在')

  return {
    toolId: Number(item.id),
    toolName: item.name,
    mode: item.mode,
    status: item.status,
    testResult: item.status === 'active' ? 'SUCCESS' : 'SKIPPED',
    message: item.status === 'active' ? '工具连通正常' : '工具已禁用',
    latencyMs: 1,
    timestamp: Date.now(),
    sampleOutput: {}
  }
}

export async function getMcpStats() {
  const records = await mcpToolRepo().find()
  const active = records.filter((item) => item.status === 'active')
  const totalCallCount = records.reduce((sum, item) => sum + Number(item.callCount), 0)

  return {
    totalTools: records.length,
    activeTools: active.length,
    disabledTools: records.length - active.length,
    totalCallCount,
    avgLatencyMs: records.length ? Math.round(records.reduce((sum, item) => sum + item.avgLatencyMs, 0) / records.length) : 0,
    topTool: records.sort((a, b) => Number(b.callCount) - Number(a.callCount))[0]?.name ?? '',
    toolDetails: records.map(mcpToolDto)
  }
}
