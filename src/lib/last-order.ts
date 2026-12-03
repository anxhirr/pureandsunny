/** Remembers the last order (this tab) so the confirmation page can load it without asking for the phone again. */
const KEY = 'ps-last-order'

export function saveLastOrder(number: string, phone: string) {
  sessionStorage.setItem(KEY, JSON.stringify({ number, phone }))
}

export function lastOrderPhone(number: string): string | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { number: string; phone: string } | null
    return v && v.number === number ? v.phone : null
  } catch {
    return null
  }
}
