import { test, expect } from '@playwright/test'

test('Settings Dialog Test', async ({ page }) => {
  await page.goto('/')

  // Click the settings button using the localized accessible label (default: es)
  await page.getByRole('button', { name: /Configuración|Settings/i }).click()

  // Wait for the dialog to appear and verify its heading
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: /Configuración|Settings/i })).toBeVisible()
})
