export function termAnchor(term: string): string {
  return term.toLowerCase().replace(/\s+/g, "-")
}
