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

export type Language = 'en' | 'tr'

/**
 * The language of the mug's texts: the one picked in the theme's options, else
 * the one Claude is set to answer in, else Turkish in Turkey and English elsewhere.
 */
export function languageOf(picked: unknown, claude: unknown, timeZone: string | undefined): Language {
  if (picked === 'English') return 'en'
  if (picked === 'Türkçe') return 'tr'
  if (typeof claude === 'string' && claude.trim() !== '' && !/^(default|auto)/i.test(claude.trim())) {
    return /^(tr\b|turk|türk)/i.test(claude.trim()) ? 'tr' : 'en'
  }
  return timeZone === 'Europe/Istanbul' || timeZone === 'Asia/Istanbul' || timeZone === 'Turkey' ? 'tr' : 'en'
}

export function leftText(limit: Limit, language: Language): string {
  if (language === 'en') {
    if (limit.isRenewed) return 'Your limit is full again'
    return limit.left === 0 ? 'Your limit is used up' : `${limit.left}% of your limit left`
  }
  if (limit.isRenewed) return 'Limitin yenilendi'
  if (limit.left === 0) return 'Limitin bitti'
  return `Limitin %${limit.left}'${ending(limit.left)} duruyor`
}

/** When it fills again, or undefined when that is not known (or already happened). */
export function resetText(limit: Limit, now: number, language: Language): string | undefined {
  if (limit.isRenewed || limit.resetsAt === undefined) return undefined
  const minutes = Math.ceil((limit.resetsAt - now) / 60_000)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const [h, m] = language === 'en' ? ['h', 'min'] : ['sa', 'dk']
  const time = [hours > 0 ? `${hours} ${h}` : '', rest > 0 ? `${rest} ${m}` : ''].filter(p => p !== '').join(' ')
  return language === 'en' ? `Refills in ${time}` : `${time} sonra yeniden dolar`
}
