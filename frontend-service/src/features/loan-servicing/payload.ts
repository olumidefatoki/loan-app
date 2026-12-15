import { asDecimal } from './decimals'
import type { RepaymentDraft, RepaymentPayload, SettlementDraft, SettlementPayload, SettlementQuote } from './types'

function optional(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed.length === 0 ? undefined : trimmed
}

export function repaymentPayload(loanAccountId: string, draft: RepaymentDraft, idempotencyKey: string): RepaymentPayload {
  return {
    loanAccountId,
    amount: draft.amount.trim(),
    channel: draft.channel,
    idempotencyKey,
    valueDate: optional(draft.valueDate),
    externalReference: optional(draft.externalReference),
  }
}

/** The settlement amount is the quoted total, unchanged. */
export function settlementPayload(
  quote: SettlementQuote,
  draft: SettlementDraft,
  idempotencyKey: string,
): SettlementPayload | null {
  const amount = asDecimal(quote.totalDue)
  if (!amount) {
    return null
  }
  const valueDate = quote.valueDate?.trim() ?? ''
  return {
    amount,
    channel: draft.channel,
    idempotencyKey,
    valueDate: valueDate.length > 0 ? valueDate : undefined,
    externalReference: optional(draft.externalReference),
  }
}
