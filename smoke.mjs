import { chromium, webkit } from 'playwright'
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch({
    executablePath: engine === chromium ? process.env.CHROMIUM_PATH : undefined,
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 670 } })
    const errors = []
    page.on('pageerror', e => errors.push(e))
    // Sample the game mix before it reaches the speakers.
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect
      AudioNode.prototype.connect = function (destination, ...args) {
        if (destination === this.context.destination) {
          const meter = this.context.createAnalyser()
          connect.call(this, meter)
          const samples = new Float32Array(meter.fftSize)
          window.level = () => {
            meter.getFloatTimeDomainData(samples)
            return Math.max(...samples)
          }
        }
        return connect.call(this, destination, ...args)
      }
    })
    await page.goto('http://localhost:4173')
    await page.waitForTimeout(3200)
    await page.screenshot({ path: '/tmp/' + engine.name() + '.png' })
    await page.getByText('Sound on').waitFor({ timeout: 3000 })
    await page.click('#start', { timeout: 3000 })
    await page.getByRole('heading', { name: 'Driving Miss Daisy' }).waitFor({ timeout: 2000 })
    await page.keyboard.press('Space')
    await page.getByText(/DAISY → 480/).waitFor({ timeout: 3000 })
    await page
      .locator('#tide')
      .filter({ hasText: /17:28:/ })
      .waitFor({ timeout: 2000 })
    await page.screenshot({ path: '/tmp/' + engine.name() + 'daisy.png' })
    await page.reload()
    await page.getByRole('button', { name: '02 · Rising Tide' }).click()
    await page.getByText(/Three tourists/).waitFor({ timeout: 2000 })
    if (await page.isVisible('#tide')) throw Error('Countdown during briefing')
    await page.keyboard.press('Space')
    await page.waitForFunction(() => window.level() > 0.01, null, { timeout: 4000 })
    await page.keyboard.press('m')
    await page.waitForFunction(() => window.level() < 0.001, null, { timeout: 3000 })
    await page.keyboard.press('r')
    await page.getByText('Sound off').waitFor({ timeout: 3000 })
    await page.click('#sound')
    await page.waitForFunction(() => window.level() > 0.01, null, { timeout: 4000 })
    await page.keyboard.down('w')
    await page.waitForTimeout(90)
    await page.keyboard.up('w')
    await page.keyboard.down('f')
    await page.getByText('BLAST HIT', { exact: false }).waitFor({ timeout: 3000 })
    await page.keyboard.up('f')
    await page.locator('#health[aria-valuenow="2"]').waitFor({ timeout: 2000 })
    await page.waitForTimeout(700)
    await page.screenshot({ path: '/tmp/' + engine.name() + 'damage.png' })
    await page.keyboard.press('r')
    await page.keyboard.down('w')
    await page.waitForTimeout(1800)
    await page.keyboard.up('w')
    await page.locator('#health[aria-valuenow="3"]').waitFor({ timeout: 2000 })
    await page.keyboard.down('d')
    await page
      .locator('#guide')
      .filter({ hasText: /BEACH → 5/ })
      .waitFor({ timeout: 8000 })
    await page.locator('.dial.unsafe').filter({ hasText: 'SPEED' }).waitFor({ timeout: 2000 })
    await page.keyboard.down('Space')
    await page.waitForTimeout(150)
    await page.keyboard.up('Space')
    await page.keyboard.up('d')
    await page.keyboard.down('f')
    await page.screenshot({ path: '/tmp/' + engine.name() + 'combat.png' })
    await page.waitForTimeout(900)
    await page.keyboard.up('f')
    console.log(engine.name(), await page.innerText('#guide'))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: '/tmp/' + engine.name() + 'fly.png' })
    await page.keyboard.down('s')
    await page.locator('.dial.unsafe').filter({ hasText: 'DESCENT' }).waitFor({ timeout: 2000 })
    await page.keyboard.up('s')
    await page.keyboard.press('p')
    await page.locator('#tide').waitFor({ state: 'hidden', timeout: 2000 })
    await page.getByText('Resume →').waitFor({ timeout: 2000 })
    await page.waitForFunction(() => window.level() < 0.001, null, { timeout: 3000 })
    await page.keyboard.press('r')
    await page.keyboard.down('w')
    await page.waitForTimeout(380)
    await page.keyboard.up('w')
    await page.keyboard.down('d')
    await page.locator('#scene[data-mode="crash"]').waitFor({ timeout: 5000 })
    await page.waitForTimeout(420)
    await page.screenshot({ path: '/tmp/' + engine.name() + 'wreck.png' })
    await page.getByRole('heading', { name: 'Lighthouse' }).waitFor({ timeout: 6000 })
    await page.keyboard.up('d')
    await page.setViewportSize({ width: 980, height: 600 })
    await page.getByRole('button', { name: '03 · High Pass' }).click()
    await page
      .getByText('Get all three out before the collapse and return them to the lookout.', {
        exact: true,
      })
      .waitFor({ timeout: 2000 })
    await page.getByText(/Three hikers/).waitFor({ timeout: 2000 })
    await page.click('#start')
    await page.getByText(/CAVE → 960/).waitFor({ timeout: 3000 })
    await page.locator('#tide').filter({ hasText: 'COLLAPSE' }).waitFor({ timeout: 2000 })
    await page.screenshot({ path: '/tmp/' + engine.name() + 'cave.png' })
    await page.keyboard.down('w')
    await page.waitForTimeout(1500)
    await page.keyboard.down('d')
    await page.getByRole('heading', { name: 'Cave roof' }).waitFor({ timeout: 9000 })
    if (await page.isVisible('#tide')) throw Error('Unexpected mountain countdown')
    await page.keyboard.up('w')
    await page.keyboard.up('d')
    await page.getByRole('button', { name: '02 · Rising Tide' }).click()
    await page.keyboard.press('Escape')
    await page.locator('#tide').waitFor({ timeout: 2000 })
    await page.keyboard.down('w')
    await page.waitForTimeout(1900)
    await page.keyboard.up('w')
    await page.keyboard.down('d')
    await page
      .locator('#instruments #guide')
      .filter({ hasText: 'OVER BEACH' })
      .waitFor({ timeout: 20000 })
    await page.keyboard.up('d')
    await page.screenshot({ path: '/tmp/' + engine.name() + 'beach.png' })
    // This isolated browser context starts with an empty wallet.
    await page.evaluate(() =>
      localStorage.setItem(
        'sloplifter.hangar.v1',
        JSON.stringify({ credits: 600, owned: [], active: [] }),
      ),
    )
    await page.reload()
    await page.click('#hangar')
    const selected = page.locator('dialog li:focus')
    await page.keyboard.press('d')
    await selected.filter({ hasText: 'Air suspension' }).waitFor({ timeout: 2000 })
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('s')
    await page.keyboard.press('ArrowDown')
    await selected.filter({ hasText: 'Passenger seat 2' }).waitFor({ timeout: 2000 })
    await page.keyboard.press('Enter')
    await selected.filter({ hasText: 'Remove' }).waitFor({ timeout: 2000 })
    await page.keyboard.press('w')
    await page.keyboard.press('ArrowUp')
    await selected.filter({ hasText: 'Flight controls' }).waitFor({ timeout: 2000 })
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('a')
    await selected.filter({ hasText: 'Flight controls' }).waitFor({ timeout: 2000 })
    await page.reload()
    await page.getByText('Hangar · 0 cr').waitFor({ timeout: 3000 })
    await page.getByRole('button', { name: '02 · Rising Tide' }).click()
    await page
      .getByText('Rescue all three and fly them over the lighthouse to the city dock.', {
        exact: true,
      })
      .waitFor({ timeout: 3000 })
    await page.screenshot({ path: '/tmp/' + engine.name() + 'brief.png' })
    await page.click('#hangar')
    await page.getByRole('button', { name: 'Remove' }).first().waitFor({ timeout: 3000 })
    await page.screenshot({ path: '/tmp/' + engine.name() + 'hangar.png' })
    if (errors.length) throw errors[0]
  } finally {
    await browser.close()
  }
}
