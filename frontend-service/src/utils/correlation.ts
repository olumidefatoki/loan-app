const SAFE_CORRELATION = /^[A-Za-z0-9\-_.]{1,64}$/

export function createCorrelationId(): string {
  const generated = crypto.randomUUID()
  return SAFE_CORRELATION.test(generated) ? generated : generated.replace(/[^A-Za-z0-9\-_.]/g, '').slice(0, 64)
}
