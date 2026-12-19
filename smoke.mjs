import { chromium, webkit } from 'playwright'
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch({
    executablePath: engine === chromium ? process.env.CHROMIUM_PATH : undefined,
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 670 } })
    const errors = []
    page.on('pageerror', e => errors.push(e))
    await page.goto('http://localhost:4173')
    await page.waitForTimeout(3200)
    await page.screenshot({ path: '/tmp/' + engine.name() + '.png' })
    await page.click('#start', { timeout: 3000 })
    await page.keyboard.down('w')
    await page.waitForTimeout(800)
    await page.keyboard.up('w')
    await page.keyboard.down('d')
    await page.keyboard.down('Space')
    await page.waitForTimeout(600)
    await page.keyboard.up('Space')
    await page.getByText('TANK LOCK', { exact: false }).waitFor({ timeout: 8000 })
    await page.keyboard.up('d')
    await page.keyboard.down('f')
    await page.screenshot({ path: '/tmp/' + engine.name() + 'combat.png' })
    await page.waitForTimeout(900)
    await page.keyboard.up('f')
    console.log(engine.name(), await page.innerText('#guide'))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: '/tmp/' + engine.name() + 'fly.png' })
    await page.keyboard.press('p')
    await page.getByText('Resume →').waitFor({ timeout: 2000 })
    await page.keyboard.press('r')
    await page.keyboard.down('w')
    await page.waitForTimeout(380)
    await page.keyboard.up('w')
    await page.keyboard.down('a')
    await page.getByRole('heading', { name: 'Lighthouse' }).waitFor({ timeout: 5000 })
    await page.keyboard.up('a')
    if (errors.length) throw errors[0]
  } finally {
    await browser.close()
  }
}
