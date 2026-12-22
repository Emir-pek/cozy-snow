import type { SessionRateLimit } from 'claude-code'

/** The 5-hour window as the mug shows it. */
export type Limit = {
  /** 0 to 100. */
  used: number
  /** Whole percent left; at least 1 until the limit is really used up. */
  left: number
  resetsAt?: number
  /** The reset time has passed since Claude last reported, so it is full again. */
  isRenewed: boolean
}

/** The 5-hour window from what Claude reported, or undefined when it reported none. */
export function limitOf(windows: readonly SessionRateLimit[], now: number): Limit | undefined {
  const found = windows.find(w => w.kind === 'five_hour')
  if (found === undefined) {
    return undefined
  }
  const parsed = found.resetsAt === undefined ? NaN : Date.parse(found.resetsAt)
  const resetsAt = Number.isNaN(parsed) ? undefined : parsed
  if (resetsAt !== undefined && resetsAt <= now) {
    return { used: 0, left: 100, resetsAt, isRenewed: true }
  }
  const used = Math.min(100, Math.max(0, found.percentUsed))
  const left = used >= 100 ? 0 : Math.max(1, Math.round(100 - used))
  return { used, left, resetsAt, isRenewed: false }
}

const ONES = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u']
const TENS = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı']

/** The possessive ending of a number from 0 to 100, as it is read aloud: 65'i, 40'ı, 6'sı. */
export function ending(n: number): string {
  if (n === 0) return 'ı'
  if (n === 100) return 'ü'
  return (n % 10 === 0 ? TENS[n / 10] : ONES[n % 10]) ?? ''
}

export function leftText(limit: Limit): string {
  if (limit.isRenewed) return 'Limitin yenilendi'
  if (limit.left === 0) return 'Limitin bitti'
  return `Limitin %${limit.left}'${ending(limit.left)} duruyor`
}

/** When it fills again, or undefined when that is not known (or already happened). */
export function resetText(limit: Limit, now: number): string | undefined {
  if (limit.isRenewed || limit.resetsAt === undefined) return undefined
  const minutes = Math.ceil((limit.resetsAt - now) / 60_000)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const parts = [hours > 0 ? `${hours} sa` : '', rest > 0 ? `${rest} dk` : '']
  return `${parts.filter(p => p !== '').join(' ')} sonra yeniden dolar`
}
