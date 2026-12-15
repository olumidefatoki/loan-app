import { hidesConfigurationValue, redactLongNumbers } from '../../utils/sensitive'
import type { ChangeRequest, IntegrationHealth, SystemConfiguration } from './types'

export function protectConfiguration(row: SystemConfiguration): SystemConfiguration {
  if (hidesConfigurationValue(row.key, row.sensitive, row.masked)) {
    return { ...row, value: null, masked: true }
  }
  return { ...row, value: row.value == null ? null : redactLongNumbers(row.value) }
}

export function protectChange(change: ChangeRequest): ChangeRequest {
  if (hidesConfigurationValue(change.targetKey, change.sensitive, false)) {
    return { ...change, currentValue: null, proposedValue: null, sensitive: true }
  }
  return {
    ...change,
    currentValue: change.currentValue == null ? null : redactLongNumbers(change.currentValue),
    proposedValue: change.proposedValue == null ? null : redactLongNumbers(change.proposedValue),
  }
}

export function protectHealth(raw: Partial<IntegrationHealth> | null | undefined): IntegrationHealth {
  return {
    provider: raw?.provider ?? null,
    status: raw?.status ?? null,
    circuit: raw?.circuit ?? null,
    remoteCallsEnabled: raw?.remoteCallsEnabled ?? null,
    pending: raw?.pending ?? null,
    unknown: raw?.unknown ?? null,
    reconciliationRequired: raw?.reconciliationRequired ?? null,
    deadLetters: raw?.deadLetters ?? null,
  }
}

export function visibleConfigValue(row: SystemConfiguration): string {
  if (row.sensitive || row.masked || row.value == null || row.value.trim().length === 0) {
    return row.sensitive || row.masked ? 'Hidden' : 'Not supplied'
  }
  return row.value
}
