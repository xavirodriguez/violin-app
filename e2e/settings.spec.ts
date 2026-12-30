import { test, expect } from '@playwright/test'

test.describe('Settings Dialog & Localization', () => {
  test('opens Settings dialog and switches interface language reactively', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('button', { name: /Configuración|Settings/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { name: /Configuración|Settings/i })).toBeVisible()

    // Switch language to English via the language combobox
    const langTrigger = dialog.locator('#language-select')
    if (await langTrigger.isVisible()) {
      await langTrigger.click()
      await page.getByRole('option', { name: /English/i }).click()
      await expect(dialog.getByRole('heading', { name: 'Settings' })).toBeVisible()
    }
  })
})
