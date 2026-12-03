/** 12500 → "12 500 L" (manual grouping so server and every browser agree; NBSP keeps it on one line). */
export function formatLek(value: number) {
  const n = Math.round(value)
  const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')
  return `${n < 0 ? '−' : ''}${digits}\u00a0L`
}

// Albanian names are spelled out by hand: not every browser ships sq-AL locale data, and server
// and client must render identical text. Times are always shown in Albania's timezone.
const MONTHS = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor']
const MONTHS_SHORT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj']
const WEEKDAYS = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë']
const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Tirane',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
})
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function parts(d: Date | string) {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(d)).map((x) => [x.type, x.value]))
  return { y: p.year!, m: Number(p.month) - 1, d: Number(p.day), hh: p.hour!, mm: p.minute!, wd: WD.indexOf(p.weekday!) }
}

/** 3 dhjetor 2026 */
export const formatDate = (d: Date | string) => {
  const p = parts(d)
  return `${p.d} ${MONTHS[p.m]} ${p.y}`
}
/** 3 dhj, 11:53 */
export const formatDateTime = (d: Date | string) => {
  const p = parts(d)
  return `${p.d} ${MONTHS_SHORT[p.m]}, ${p.hh}:${p.mm}`
}
/** e enjte, 3 dhjetor */
export const formatWeekday = (d: Date | string) => {
  const p = parts(d)
  return `${WEEKDAYS[p.wd]}, ${p.d} ${MONTHS[p.m]}`
}
/** 11:53 */
export const formatTime = (d: Date | string) => {
  const p = parts(d)
  return `${p.hh}:${p.mm}`
}

export function pluralize(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}
