export function toNumber(value: string | number | null | undefined) {
  if (value == null) return value
  return Number(value)
}

export function toIso(value: Date | null | undefined) {
  return value ? value.toISOString() : null
}
