import data from './order.json'

export const stages = ['received', 'matching', 'offered', 'shipping', 'shipped'] as const
export type Stage = (typeof stages)[number]

interface RequestLine {
  id: number
  clientName: string
  quantity: number
  unit: string
}

interface Offer {
  status: 'matched'
  supplierName: string
  supplierSku: string
  unitPriceKopecks: number
  lineTotalKopecks: number
  shippingEta: string | null
}

const noOffer = {
  status: 'pending',
  supplierName: null,
  supplierSku: null,
  unitPriceKopecks: null,
  lineTotalKopecks: null,
  shippingEta: null,
} as const

export type Item = RequestLine & (Offer | typeof noOffer)

function readItem(row: (typeof data.items)[number]): Item {
  const { status, supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, quantity } = row
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error(`Некорректное количество в позиции №${row.id}`)
  }
  if (
    status === 'pending' &&
    [supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, row.shippingEta].every(
      (value) => value === null,
    )
  ) {
    return { ...row, ...noOffer }
  }
  if (
    status === 'matched' &&
    supplierName &&
    supplierSku &&
    unitPriceKopecks !== null &&
    unitPriceKopecks >= 0 &&
    Number.isSafeInteger(unitPriceKopecks) &&
    lineTotalKopecks === unitPriceKopecks * quantity &&
    Number.isSafeInteger(lineTotalKopecks)
  ) {
    return { ...row, status, supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks }
  }
  throw new Error(`Некорректное предложение в позиции №${row.id}`)
}

export const order = { ...data, items: data.items.map(readItem) }

// Платёж и обработка заявки — отдельные признаки даже при фиксированных сценариях демо.
const paymentByStage = {
  received: 'unissued',
  matching: 'unpaid',
  offered: 'unpaid',
  shipping: 'paid',
  shipped: 'paid',
} as const satisfies Record<Stage, 'unissued' | 'unpaid' | 'paid'>

export function snapshot(stage: Stage) {
  const items: Item[] =
    stage === 'received' ? order.items.map((item) => ({ ...item, ...noOffer })) : order.items
  const matched = items.filter((item) => item.status === 'matched')
  const payment = paymentByStage[stage]

  return {
    items,
    matchedCount: matched.length,
    pendingCount: items.length - matched.length,
    totalKopecks: matched.length
      ? matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0)
      : null,
    payment,
    invoiceAvailable: payment !== 'unissued',
  }
}

const currency = { style: 'currency', currency: order.currency } as const
const rubles = new Intl.NumberFormat('ru-RU', {
  ...currency,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})
const withKopecks = new Intl.NumberFormat('ru-RU', currency)

export function money(kopecks: number): string {
  return (kopecks % 100 === 0 ? rubles : withKopecks).format(kopecks / 100)
}
