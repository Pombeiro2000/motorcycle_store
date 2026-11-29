const priceFormatter = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' })

/** Preço em cêntimos → "8 290,00 €" */
export function formatPrice(cents: number): string {
  return priceFormatter.format(cents / 100)
}

const dateFormatter = new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium', timeStyle: 'short' })

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}
