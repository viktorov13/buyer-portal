import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'

const invoice = (page: Page) => page.getByRole('link', { name: /Скачать счёт/ })
const rows = (page: Page) => page.locator('tbody tr')

async function checkWidth(page: Page) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready
    return document.documentElement.scrollWidth - document.documentElement.clientWidth
  })
  expect(overflow).toBeLessThanOrEqual(0)
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Заявка №\s*853933/)
})

test('У заявки десять позиций, а в счёте только подобранные товары', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Подбираем товары' })).toBeVisible()
  await expect(rows(page)).toHaveCount(10)
  await expect(page.getByText('131 786 ₽', { exact: true }).first()).toBeVisible()
  await checkWidth(page)

  const pending = page.waitForEvent('download')
  await invoice(page).click()
  const download = await pending
  const actual = await readFile(await download.path())
  const expected = await readFile('public/materials/invoice-demo.pdf')
  expect(actual.equals(expected), 'Скачанный счёт должен совпадать с учебным PDF').toBe(true)
})

test('Реквизиты плательщика доступны в диалоге', async ({ page }) => {
  await page.getByRole('button', { name: /Реквизиты покупателя/ }).click()
  const dialog = page.getByRole('dialog')
  for (const value of [
    'ООО Учебный покупатель',
    '0000000000',
    'Учебный адрес, дом 0',
    'buyer@example.com',
  ]) {
    await expect(dialog).toContainText(value)
  }
  await checkWidth(page)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('Фильтры и поиск различают исходный товар и предложение поставщика', async ({ page }) => {
  await page.getByRole('button', { name: /В подборе\s*1/ }).click()
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText('Тройник DN160/110 45°')
  await expect(rows(page)).not.toContainText('₽')
  await checkWidth(page)
  await page.getByRole('button', { name: /Подобраны\s*9/ }).click()
  await expect(rows(page)).toHaveCount(9)
  await page.getByRole('button', { name: /Все\s*10/ }).click()
  await expect(rows(page)).toHaveCount(10)

  const search = page.getByRole('searchbox')
  await search.fill('sinikon')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText('Труба НПВХ')
  await search.fill('неттакоготовара')
  await expect(rows(page)).toHaveCount(0)
  await search.clear()
  await expect(rows(page)).toHaveCount(10)
})

test('Этап обработки, статус оплаты и доступность счёта меняются согласованно', async ({
  page,
}) => {
  const stages = [
    ['Заявка принята', 'Не выставлен'],
    ['Подбираем товары', 'Не оплачен'],
    ['Предложение готово', 'Не оплачен'],
    ['Готовим к отгрузке', 'Оплачен'],
    ['Товары отгружены', 'Оплачен'],
  ] as const

  for (const [title, payment] of stages) {
    await page.getByRole('button', { name: /Демо-режим/ }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: title }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible()
    await expect(page.getByText(payment, { exact: true })).toBeVisible()
    await expect(invoice(page)).toHaveCount(payment === 'Не выставлен' ? 0 : 1)
    await checkWidth(page)
  }
})
