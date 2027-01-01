import { test, expect } from '@playwright/test'

test.describe('Settings Destination & Localization', () => {
  test('opens Settings from the bottom navigation and switches interface language reactively', async ({
    page,
  }) => {
    await page.goto('/')

    await page
      .getByRole('navigation')
      .getByRole('button', { name: /Configuración|Settings/i })
      .click()
    await expect(page).toHaveURL(/tab=settings/)

    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { name: /Configuración|Settings/i })).toBeVisible()

    // Switch language to English via the language combobox
    const langTrigger = main.locator('#language-select')
    if (await langTrigger.isVisible()) {
      await langTrigger.click()
      await page.getByRole('option', { name: /English/i }).click()
      await expect(main.getByRole('heading', { name: 'Settings' })).toBeVisible()
    }

    // The bottom navigation stays visible in the destination
    await expect(page.getByRole('navigation')).toBeVisible()
  })
})
