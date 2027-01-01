import { test, expect } from '@playwright/test'

const REFERENCE_VIEWPORTS = [
  { name: 'tablet compacta horizontal', width: 1024, height: 768, split: true },
  { name: 'tablet estándar horizontal', width: 1180, height: 820, split: true },
  { name: 'tablet estándar vertical', width: 820, height: 1180, split: false },
  { name: 'tablet de baja altura', width: 1280, height: 720, split: true },
  { name: 'móvil vertical', width: 390, height: 844, split: false },
  { name: 'escritorio', width: 1366, height: 768, split: true },
] as const

for (const viewport of REFERENCE_VIEWPORTS) {
  test(`score and fingerboard stay visible together at ${viewport.name} (${viewport.width}×${viewport.height})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.goto('/')

    const nav = page.getByRole('navigation')
    const score = page.getByTestId('score-region')
    const fingerboard = page.getByTestId('fingerboard-card')
    const controls = page.getByTestId('practice-controls')

    await expect(nav).toBeVisible()
    await expect(score).toBeVisible()
    await expect(fingerboard).toBeVisible()
    await expect(controls).toBeVisible()

    const navBox = await nav.boundingBox()
    const scoreBox = await score.boundingBox()
    const fingerboardBox = await fingerboard.boundingBox()
    expect(navBox).not.toBeNull()
    expect(scoreBox).not.toBeNull()
    expect(fingerboardBox).not.toBeNull()
    if (!navBox || !scoreBox || !fingerboardBox) return

    // Both regions have real dimensions
    expect(scoreBox.width).toBeGreaterThan(120)
    expect(scoreBox.height).toBeGreaterThan(120)
    expect(fingerboardBox.width).toBeGreaterThan(120)
    expect(fingerboardBox.height).toBeGreaterThan(80)

    // Both stay inside the usable viewport above the bottom navigation
    expect(scoreBox.y).toBeGreaterThanOrEqual(0)
    expect(fingerboardBox.y).toBeGreaterThanOrEqual(0)
    expect(scoreBox.y + scoreBox.height).toBeLessThanOrEqual(navBox.y + 1)
    expect(fingerboardBox.y + fingerboardBox.height).toBeLessThanOrEqual(navBox.y + 1)

    // Regions never overlap: two columns when split, stacked otherwise
    if (viewport.split) {
      expect(scoreBox.x + scoreBox.width).toBeLessThanOrEqual(fingerboardBox.x + 1)
      // The score column uses most of the usable width and the panel keeps a readable size
      expect(scoreBox.width).toBeGreaterThan(fingerboardBox.width)
    } else {
      expect(scoreBox.y + scoreBox.height).toBeLessThanOrEqual(fingerboardBox.y + 1)
    }

    // No vertical page scroll during a normal practice session
    const scroll = await page.evaluate(() => ({
      document: document.documentElement.scrollHeight - window.innerHeight,
      body: document.body.scrollHeight - window.innerHeight,
      offset: window.scrollY,
    }))
    expect(scroll.document).toBeLessThanOrEqual(1)
    expect(scroll.body).toBeLessThanOrEqual(1)
    expect(scroll.offset).toBe(0)
  })
}
