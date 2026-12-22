import { describe, expect, it } from 'vitest'
import { money, order, snapshot, stages } from './order'
import data from './order.json'

describe('Заявка покупателя', () => {
  it('показывает исходные позиции без подмены названий, цен и сроков', () => {
    const current = snapshot('matching')
    expect(order).toEqual(data)
    expect(current.items).toEqual(data.items)
    expect(current.items).toHaveLength(data.totalCount)
    expect(new Set(current.items.map((item) => item.id)).size).toBe(10)
    expect(current.matchedCount).toBe(data.processedCount)
    expect(current.payment).toBe(data.paymentStatus)
  })

  it('сверяет суммы девяти строк и итог в копейках', () => {
    const current = snapshot('matching')
    const priced = current.items.filter((item) => item.status === 'matched')
    expect(priced).toHaveLength(9)
    for (const item of priced) {
      expect(item.lineTotalKopecks).toBe(item.quantity * item.unitPriceKopecks)
    }
    expect(current.totalKopecks).toBe(data.totalKopecks)
    expect(current.totalKopecks).toBe(13_178_600)
  })

  it('сохраняет десятую позицию без предложения и цены даже после отгрузки остальных', () => {
    const pending = snapshot('shipped').items.filter((item) => item.status === 'pending')
    expect(pending).toEqual([
      {
        id: 10,
        clientName: 'Тройник DN160/110 45°',
        quantity: 4,
        unit: 'шт.',
        status: 'pending',
        supplierName: null,
        supplierSku: null,
        shippingEta: null,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
      },
    ])
  })

  it('при получении заявки сохраняет только запрос покупателя, без нулевой суммы', () => {
    const initial = snapshot('received')
    expect(initial.matchedCount).toBe(0)
    expect(initial.pendingCount).toBe(10)
    expect(initial.totalKopecks).toBeNull()
    for (const [index, item] of initial.items.entries()) {
      expect(item).toEqual({
        ...data.items[index],
        status: 'pending',
        supplierName: null,
        supplierSku: null,
        shippingEta: null,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
      })
    }
    expect(snapshot('matching').items).toEqual(data.items)
  })

  it('связывает платёж со счётом, сохраняя его состав на последующих этапах', () => {
    const snapshots = stages.map(snapshot)
    expect(snapshots.map((state) => state.payment)).toEqual([
      'unissued',
      'unpaid',
      'unpaid',
      'paid',
      'paid',
    ])
    expect(snapshots.map((state) => state.invoiceAvailable)).toEqual([
      false,
      true,
      true,
      true,
      true,
    ])
    for (const state of snapshots.slice(1)) {
      expect(state.items).toEqual(data.items)
      expect(state.pendingCount).toBe(1)
      expect(state.totalKopecks).toBe(data.totalKopecks)
    }
  })
})

describe('Формат суммы', () => {
  it.each([
    [13_178_600, '131\u00a0786\u00a0₽'],
    [203_800, '2\u00a0038\u00a0₽'],
    [150, '1,50\u00a0₽'],
    [1, '0,01\u00a0₽'],
    [0, '0\u00a0₽'],
  ])('форматирует %i копеек', (amount, formatted) => {
    expect(money(amount)).toBe(formatted)
  })
})
