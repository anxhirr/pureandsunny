/** Keeps digits and a leading +; maps local Albanian 06x numbers to +355. */
export function normalizePhone(raw: string) {
  let s = raw.replace(/[^\d+]/g, '')
  if (s.startsWith('00')) s = `+${s.slice(2)}`
  if (/^0\d{8,9}$/.test(s)) s = `+355${s.slice(1)}`
  if (/^6\d{8}$/.test(s)) s = `+355${s}`
  return s
}

export function phonesMatch(a: string, b: string) {
  const da = normalizePhone(a).replace(/\D/g, '')
  const db = normalizePhone(b).replace(/\D/g, '')
  return da.length >= 8 && db.length >= 8 && da.slice(-8) === db.slice(-8)
}

export function isValidPhone(raw: string) {
  const digits = normalizePhone(raw).replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15
}
