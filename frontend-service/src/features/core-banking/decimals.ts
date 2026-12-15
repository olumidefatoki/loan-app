const DECIMAL_KEYS = ['amount', 'appliedAmount', 'expectedAmount', 'actualAmount'] as const

const DECIMAL_PATTERN = new RegExp(`"(${DECIMAL_KEYS.join('|')})"\\s*:\\s*(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)`, 'g')

export function preserveCoreDecimals(payload: string): unknown {
  return JSON.parse(payload.replace(DECIMAL_PATTERN, '"$1":"$2"')) as unknown
}
