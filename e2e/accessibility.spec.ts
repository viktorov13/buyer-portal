import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('Доступность заявки и модальных окон по правилам WCAG A и AA', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  for (const modal of [null, 'Реквизиты покупателя', 'Демо-режим']) {
    if (modal) {
      await page.getByRole('button', { name: modal }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
    }
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const issues = violations.map(({ id, nodes }) => ({
      id,
      errors: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    }))
    expect.soft(issues, modal ?? 'Заявка').toEqual([])
    if (modal) await page.keyboard.press('Escape')
  }
})
