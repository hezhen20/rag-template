import { AppDataSource } from '../config/data-source.js'
import { AiConfig } from '../entities/AiConfig.js'
import { toNumber } from '../utils/mapper.js'

const aiConfigRepo = () => AppDataSource.getRepository(AiConfig)

function aiConfigDto(item: AiConfig) {
  return {
    id: toNumber(item.id),
    configKey: item.configKey,
    configValue: item.configValue,
    valueType: item.valueType,
    groupName: item.groupName,
    label: item.label,
    description: item.description,
    defaultValue: item.defaultValue,
    minValue: item.minValue,
    maxValue: item.maxValue
  }
}

export async function listAiConfigs() {
  const items = await aiConfigRepo().find({ where: { deleted: 0 }, order: { id: 'ASC' } })
  return items.reduce<Record<string, ReturnType<typeof aiConfigDto>[]>>((acc, item) => {
    acc[item.groupName] ??= []
    acc[item.groupName].push(aiConfigDto(item))
    return acc
  }, {})
}

export async function updateAiConfigs(configs: Record<string, unknown>) {
  await Promise.all(
    Object.entries(configs).map(([configKey, configValue]) =>
      aiConfigRepo().update({ configKey }, { configValue: String(configValue) })
    )
  )
}

export async function resetAiConfigGroup(groupName: string) {
  const items = await aiConfigRepo().findBy({ groupName, deleted: 0 })
  await Promise.all(items.map((item) => aiConfigRepo().update(item.id, { configValue: item.defaultValue })))
}

export async function resetAllAiConfigs() {
  const items = await aiConfigRepo().findBy({ deleted: 0 })
  await Promise.all(items.map((item) => aiConfigRepo().update(item.id, { configValue: item.defaultValue })))
}

export function listAiModels() {
  return ['qwen-turbo', 'qwen-plus', 'qwen-max', 'qwen-max-longcontext']
}
