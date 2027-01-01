import { test, expect } from '@playwright/test'

test.use({
  permissions: ['microphone'],
  launchOptions: {
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
})

test('leaving Practice pauses the session and returning offers an explicit resume', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.goto('/')

  // Start the session (3s countdown) and wait for the active transport
  await page.getByRole('button', { name: /Empezar|Start Practice/i }).click()
  await expect(page.getByRole('button', { name: /Pausar|Pause/i })).toBeVisible({
    timeout: 15000,
  })

  // Leave Practice through the bottom navigation
  const nav = page.getByRole('navigation')
  await nav.getByRole('button', { name: /Afinador|Tuner/i }).click()
  await expect(page).toHaveURL(/tab=tuner/)

  // Return to Practice: session is paused and requires an explicit resume
  await nav.getByRole('button', { name: /Práctica|Practice/i }).click()
  await expect(page).not.toHaveURL(/tab=/)
  await expect(page.getByRole('button', { name: /Reanudar|Resume/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /Pausar|Pause/i })).toBeHidden()
  await expect(page.getByTestId('fingerboard-card')).toBeVisible()
})
