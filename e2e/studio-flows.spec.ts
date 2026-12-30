import { test, expect } from '@playwright/test'

test.describe('Violin Studio Core Flows', () => {
  test('loads Practice Studio immediately and allows switching exercises in one click', async ({
    page,
  }) => {
    await page.goto('/')

    // Reference tones in header
    await expect(
      page.getByRole('group', { name: /Tonos de referencia|Reference tones/i }),
    ).toBeVisible()

    // Primary start action is immediately available
    await expect(page.getByRole('button', { name: /Empezar|Start Practice/i })).toBeVisible()

    // Open exercise picker and choose the second exercise
    const exerciseButtons = page
      .locator('main button')
      .filter({ has: page.locator('svg.lucide-list-music') })
    await exerciseButtons.first().click()

    const pickerDialog = page.getByRole('dialog')
    await expect(pickerDialog).toBeVisible()

    const rows = pickerDialog.locator('button[type="button"]:has(span.font-semibold)')
    const secondRowName = await rows.nth(1).locator('span.font-semibold').textContent()
    await rows.nth(1).click()

    await expect(pickerDialog).toBeHidden()
    if (secondRowName) {
      await expect(
        page.getByRole('button', { name: new RegExp(secondRowName.trim(), 'i') }),
      ).toBeVisible()
    }
    await expect(page).toHaveURL(/\?exercise=/)
  })

  test('navigates across Practice, Tuner, and Progress Dashboard tabs with URL sync', async ({
    page,
  }) => {
    await page.goto('/')

    // Switch to Tuner tab
    await page.getByRole('tab', { name: /Afinador|Tuner/i }).click()
    await expect(page).toHaveURL(/tab=tuner/)
    await expect(page.getByRole('button', { name: /Iniciar afinador|Start Tuner/i })).toBeVisible()

    // Switch to Progress Dashboard tab
    await page.getByRole('tab', { name: /Progreso|Progress/i }).click()
    await expect(page).toHaveURL(/tab=dashboard/)
    await expect(page.getByRole('button', { name: /Exportar|Export/i })).toBeVisible()

    // Sub-tabs inside AnalyticsDashboard
    const roadmapTab = page.getByRole('tab', { name: /Ruta|Roadmap/i })
    await roadmapTab.click()
    await expect(roadmapTab).toHaveAttribute('data-state', 'active')

    const achievementsTab = page.getByRole('tab', { name: /Logros|Achievements/i })
    await achievementsTab.click()
    await expect(achievementsTab).toHaveAttribute('data-state', 'active')
  })
})
