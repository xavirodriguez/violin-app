import { test, expect } from '@playwright/test'

test.describe('Violin Studio Core Flows', () => {
  test('loads Practice Studio immediately and allows switching exercises from the options panel', async ({
    page,
  }) => {
    await page.goto('/')

    // Bottom navigation exposes the four destinations, Practice active by default
    const nav = page.getByRole('navigation', { name: /Navegación principal|Main navigation/i })
    await expect(nav).toBeVisible()
    await expect(nav.getByRole('button', { name: /Práctica|Practice/i })).toHaveAttribute(
      'aria-current',
      'page',
    )

    // Primary start action is immediately available
    await expect(page.getByRole('button', { name: /Empezar|Start Practice/i })).toBeVisible()

    // Open the contextual options panel and change the exercise
    await page.getByRole('button', { name: /Opciones de práctica|Practice options/i }).click()
    const optionsDialog = page.getByRole('dialog', {
      name: /Opciones de práctica|Practice options/i,
    })
    await expect(optionsDialog).toBeVisible()
    await optionsDialog.getByRole('button', { name: /Cambiar ejercicio|Change Exercise/i }).click()

    const pickerDialog = page.getByRole('dialog', { name: /Cambiar ejercicio|Change Exercise/i })
    await expect(pickerDialog).toBeVisible()

    const rows = pickerDialog.locator('button[type="button"]:has(span.font-semibold)')
    const secondRowName = await rows.nth(1).locator('span.font-semibold').textContent()
    await rows.nth(1).click()

    await expect(pickerDialog).toBeHidden()
    if (secondRowName) {
      await expect(page.getByRole('main')).toContainText(secondRowName.trim())
    }
    await expect(page).toHaveURL(/\?exercise=/)
  })

  test('navigates across Practice, Tuner, Progress and Settings with URL sync and history', async ({
    page,
  }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation')

    // Switch to Tuner destination
    await nav.getByRole('button', { name: /Afinador|Tuner/i }).click()
    await expect(page).toHaveURL(/tab=tuner/)
    await expect(nav.getByRole('button', { name: /Afinador|Tuner/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByRole('button', { name: /Iniciar afinador|Start Tuner/i })).toBeVisible()
    await expect(
      page.getByRole('group', { name: /Tonos de referencia|Reference tones/i }),
    ).toBeVisible()

    // Switch to Progress destination
    await nav.getByRole('button', { name: /Progreso|Progress/i }).click()
    await expect(page).toHaveURL(/tab=dashboard/)
    await expect(page.getByRole('button', { name: /Exportar|Export/i })).toBeVisible()

    // Sub-tabs inside AnalyticsDashboard
    const roadmapTab = page.getByRole('tab', { name: /Ruta|Roadmap/i })
    await roadmapTab.click()
    await expect(roadmapTab).toHaveAttribute('data-state', 'active')

    // Settings is a main destination
    await nav.getByRole('button', { name: /Configuración|Settings/i }).click()
    await expect(page).toHaveURL(/tab=settings/)
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toBeVisible()

    // Browser back/forward follows the history
    await page.goBack()
    await expect(page).toHaveURL(/tab=dashboard/)
    await page.goForward()
    await expect(page).toHaveURL(/tab=settings/)
    await expect(nav).toBeVisible()
  })
})
