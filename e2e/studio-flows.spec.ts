import { test, expect } from '@playwright/test'

test.describe('Violin Studio Core Flows', () => {
  test('loads Practice Studio immediately and allows switching exercises from the options panel', async ({
    page,
  }) => {
    await page.goto('/')

    // Bottom navigation exposes the five destinations, Practice active by default
    const nav = page.getByRole('navigation', { name: /Navegación principal|Main navigation/i })
    await expect(nav).toBeVisible()
    await expect(nav.getByRole('button')).toHaveCount(5)
    await expect(nav.getByRole('button', { name: /Ejercicios|Exercises/i })).toBeVisible()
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

  test('navigates across the five destinations with URL sync and history', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation')

    // Exercises destination: library by default, itinerary as second internal tab
    await nav.getByRole('button', { name: /Ejercicios|Exercises/i }).click()
    await expect(page).toHaveURL(/tab=exercises/)
    await expect(nav.getByRole('button', { name: /Ejercicios|Exercises/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByRole('tab', { name: /Biblioteca|Library/i })).toHaveAttribute(
      'data-state',
      'active',
    )
    await expect(
      page.getByRole('list', { name: /Ejercicios disponibles|Available exercises/i }),
    ).toBeVisible()
    await page.getByRole('tab', { name: /Itinerario|Learning Path/i }).click()
    await expect(
      page.getByRole('heading', { name: /Tu Ruta de Aprendizaje|Your Learning Roadmap/i }),
    ).toBeVisible()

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

    // Progress destination no longer hosts the learning path
    await nav.getByRole('button', { name: /Progreso|Progress/i }).click()
    await expect(page).toHaveURL(/tab=dashboard/)
    await expect(page.getByRole('button', { name: /Exportar|Export/i })).toBeVisible()
    await expect(page.getByRole('tab', { name: /Ruta|Roadmap/i })).toHaveCount(0)
    const achievementsTab = page.getByRole('tab', { name: /Logros|Achievements/i })
    await achievementsTab.click()
    await expect(achievementsTab).toHaveAttribute('data-state', 'active')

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

  test('selects an exercise from the library and a lesson from the itinerary straight into Practice', async ({
    page,
  }) => {
    await page.goto('/?tab=exercises')
    const nav = page.getByRole('navigation')

    // Direct URL navigation restores the Exercises destination
    await expect(nav.getByRole('button', { name: /Ejercicios|Exercises/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByRole('tab', { name: /Biblioteca|Library/i })).toHaveAttribute(
      'data-state',
      'active',
    )

    // Choosing an exercise loads it and opens Practice
    const library = page.getByRole('list', {
      name: /Ejercicios disponibles|Available exercises/i,
    })
    const row = library.getByRole('button').nth(1)
    const rowName = (await row.locator('span.font-semibold').first().textContent())?.trim()
    await row.click()

    await expect(page).not.toHaveURL(/tab=exercises/)
    await expect(page).toHaveURL(/exercise=/)
    await expect(nav.getByRole('button', { name: /Práctica|Practice/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    if (rowName) {
      await expect(page.getByRole('main')).toContainText(rowName)
    }

    // Choosing an unlocked lesson from the itinerary opens Practice as well
    await nav.getByRole('button', { name: /Ejercicios|Exercises/i }).click()
    await expect(page).toHaveURL(/tab=exercises/)
    await page.getByRole('tab', { name: /Itinerario|Learning Path/i }).click()
    const lesson = page.getByRole('button', { name: /Abrir en Práctica|Open in Practice/i }).first()
    await lesson.click()

    await expect(page).not.toHaveURL(/tab=exercises/)
    await expect(page).toHaveURL(/exercise=/)
    await expect(nav.getByRole('button', { name: /Práctica|Practice/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByRole('button', { name: /Empezar|Start Practice/i })).toBeVisible()
  })
})
