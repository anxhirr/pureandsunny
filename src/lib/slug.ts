const MAP: Record<string, string> = { ë: 'e', Ë: 'e', ç: 'c', Ç: 'c', é: 'e', è: 'e', '&': ' dhe ' }

export function slugify(input: string) {
  return input
    .replace(/[ëËçÇéè&]/g, (c) => MAP[c] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}
