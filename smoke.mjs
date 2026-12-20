import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
const shots = process.env.SMOKE_SHOTS ?? '/tmp/'
const engines = existsSync(webkit.executablePath()) ? [webkit, chromium] : [chromium]
const runKey = 'sloplifter.run.v1'
// Opens every mission up to the given one in the saved run, then reloads to the title.
async function unlock(page, mission) {
  await page.evaluate(
    ([key, furthest]) =>
      localStorage.setItem(
        key,
        JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), furthest }),
      ),
    [runKey, mission],
  )
  await page.reload()
  await page.getByRole('button', { name: 'Continue →' }).click()
}
// Lifts off from the city quay and dives into the seawall.
async function ditch(page) {
  await page.keyboard.down('w')
  await page.waitForTimeout(400)
  await page.keyboard.up('w')
  await page.keyboard.down('d')
  await page.waitForTimeout(1500)
  await page.keyboard.down('s')
  await page.locator('#scene[data-mode="crash"]').waitFor({ timeout: 15000 })
  await page.keyboard.up('d')
  await page.keyboard.up('s')
}
for (const engine of engines) {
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
    await page.screenshot({ path: shots + engine.name() + '.png' })
    await page.getByText('Sound on').waitFor({ timeout: 3000 })
    if (await page.isVisible('#hangar')) throw Error('Hangar open without a run')
    await page.getByRole('button', { name: 'New game →' }).click({ timeout: 3000 })
    await page.getByRole('heading', { name: 'Driving Miss Daisy' }).waitFor({ timeout: 2000 })
    await page.keyboard.press('Space')
    await page.getByText(/DAISY → 480/).waitFor({ timeout: 3000 })
    await page
      .locator('#tide')
      .filter({ hasText: /17:28:/ })
      .waitFor({ timeout: 2000 })
    await page.screenshot({ path: shots + engine.name() + 'daisy.png' })
    await page.reload()
    await page.getByRole('button', { name: 'Continue →' }).click()
    await page.getByRole('heading', { name: 'Driving Miss Daisy' }).waitFor({ timeout: 2000 })
    await unlock(page, 'rising-tide')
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
    await page.waitForTimeout(500)
    await page.keyboard.up('f')
    await page.locator('#health[aria-valuenow="3"]').waitFor({ timeout: 2000 })
    if (await page.locator('[data-weapon]:not([hidden])').count())
      throw Error('Civilian weapons enabled')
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
    await page.screenshot({ path: shots + engine.name() + 'combat.png' })
    await page.waitForTimeout(900)
    await page.keyboard.up('f')
    console.log(engine.name(), await page.innerText('#guide'))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: shots + engine.name() + 'fly.png' })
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
    await page.screenshot({ path: shots + engine.name() + 'wreck.png' })
    await page.getByRole('heading', { name: 'Lighthouse' }).waitFor({ timeout: 6000 })
    await page.keyboard.up('d')
    await page.getByText('HELICOPTERS 2/3').waitFor({ timeout: 2000 })
    await page.getByRole('button', { name: '01 · Driving Miss Daisy' }).waitFor({ timeout: 2000 })
    if (await page.isVisible('text=09 · Last Light')) throw Error('Locked mission offered')
    await page.setViewportSize({ width: 980, height: 600 })
    await unlock(page, 'last-light')
    await page.getByText(/A deep chasm/).waitFor({ timeout: 2000 })
    await page.getByRole('button', { name: '02 · Rising Tide' }).click()
    await page.getByText(/Three tourists/).waitFor({ timeout: 2000 })
    if (await page.isVisible('text=02 · Rising Tide')) throw Error('Briefed mission offered')
    await page.getByRole('button', { name: '09 · Last Light' }).click()
    await page.getByText(/A deep chasm/).waitFor({ timeout: 2000 })
    await page.click('#start')
    await page.getByText(/CAVE → 600/).waitFor({ timeout: 3000 })
    await page.locator('#tide').filter({ hasText: 'DUSK' }).waitFor({ timeout: 2000 })
    await unlock(page, 'below-the-rim')
    await page.getByText(/Two more tourists/).waitFor({ timeout: 2000 })
    await page.click('#start')
    await page.getByText(/SHAFT → 400/).waitFor({ timeout: 3000 })
    if (await page.isVisible('#tide')) throw Error('Unexpected night countdown')
    for (const [id, distance] of [
      ['breakwater', 1050],
      ['ferry-road', 910],
      ['long-column', 990],
      ['crossfire', 990],
      ['double-pass', 970],
      ['steel-sky', 980],
      ['first-contact', 980],
      ['last-convoy', 980],
    ]) {
      await unlock(page, id)
      await page.getByText(/MILITARY SERVICE \/ LEVEL/).waitFor({ timeout: 3000 })
      await page.click('#start')
      await page
        .locator('#guide')
        .filter({ hasText: 'TROOPS → ' + distance })
        .waitFor({ timeout: 3000 })
      if (await page.isVisible('#tide')) throw Error('Unexpected combat countdown')
      await page.locator('#health[aria-valuenow="4"]').waitFor({ timeout: 2000 })
      await page.locator('#aboard').filter({ hasText: '0/16' }).waitFor({ timeout: 2000 })
      if (await page.locator('[data-weapon][hidden]').count()) throw Error('Weapons missing')
      await page.screenshot({ path: shots + engine.name() + id + '.png' })
      if (id === 'breakwater') {
        await page.keyboard.down('w')
        await page.waitForTimeout(90)
        await page.keyboard.up('w')
        await page.keyboard.down('f')
        await page.getByText('BLAST HIT', { exact: false }).waitFor({ timeout: 3000 })
        await page.keyboard.up('f')
        await page.locator('#health[aria-valuenow="3"]').waitFor({ timeout: 2000 })
      }
    }
    await unlock(page, 'high-pass')
    await page
      .getByText('Get all three out before the collapse and return them to the lookout.', {
        exact: true,
      })
      .waitFor({ timeout: 2000 })
    await page.getByText(/Three hikers/).waitFor({ timeout: 2000 })
    await page.click('#start')
    await page.getByText(/CAVE → 960/).waitFor({ timeout: 3000 })
    await page.locator('#tide').filter({ hasText: 'COLLAPSE' }).waitFor({ timeout: 2000 })
    await page.screenshot({ path: shots + engine.name() + 'cave.png' })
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
    await page.screenshot({ path: shots + engine.name() + 'beach.png' })
    // A pre-campaign hangar profile becomes the saved run.
    await page.evaluate(key => {
      localStorage.removeItem(key)
      localStorage.setItem(
        'sloplifter.hangar.v1',
        JSON.stringify({ credits: 600, owned: [], active: [], paid: { daisy: 200 } }),
      )
    }, runKey)
    await page.reload()
    await page.getByRole('button', { name: 'Continue →' }).click()
    await page.getByText(/Three tourists/).waitFor({ timeout: 2000 })
    if (await page.evaluate(() => localStorage.getItem('sloplifter.hangar.v1')))
      throw Error('Hangar profile kept after migration')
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
    await page.getByRole('button', { name: 'Continue →' }).click()
    await page.getByText('Hangar · 0 cr').waitFor({ timeout: 3000 })
    await page
      .getByText('Rescue all three and fly them over the lighthouse to the city dock.', {
        exact: true,
      })
      .waitFor({ timeout: 3000 })
    await page.screenshot({ path: shots + engine.name() + 'brief.png' })
    await page.click('#hangar')
    await page.getByRole('button', { name: 'Remove' }).first().waitFor({ timeout: 3000 })
    await page.screenshot({ path: shots + engine.name() + 'hangar.png' })
    await page.keyboard.press('Escape')

    // Three crashes end the run, and a reload cannot undo one.
    const run = await browser.newPage({ viewport: { width: 1100, height: 670 } })
    run.on('pageerror', e => errors.push(e))
    await run.goto('http://localhost:4173')
    await run.getByRole('button', { name: 'New game →' }).click()
    await run.keyboard.press('Space')
    await ditch(run)
    await run.getByText('Helicopter lost · 2 helicopters left', { exact: false }).waitFor()
    await run.reload()
    await run.getByText(/2 helicopters · Score 0/).waitFor({ timeout: 3000 })
    await run.getByRole('button', { name: 'Continue →' }).click()
    await run.getByText('HELICOPTERS 2/3').waitFor({ timeout: 2000 })
    await run.getByText('Hangar · -300 cr').waitFor({ timeout: 2000 })
    await run.keyboard.press('Space')
    await ditch(run)
    await run.getByRole('button', { name: 'Retry →' }).click({ timeout: 8000 })
    await ditch(run)
    await run.getByRole('heading', { name: 'Game over' }).waitFor({ timeout: 8000 })
    await run.locator('#scores tr.latest').waitFor({ timeout: 2000 })
    await run.screenshot({ path: shots + engine.name() + 'gameover.png' })
    if (await run.evaluate(key => localStorage.getItem(key), runKey))
      throw Error('Save kept after game over')
    await run.reload()
    await run.getByRole('button', { name: 'New game →' }).waitFor({ timeout: 3000 })
    if ((await run.locator('#scores tbody tr').count()) !== 1) throw Error('Missing high score')
    await run.screenshot({ path: shots + engine.name() + 'scores.png' })

    // Starting over asks first and leaves the abandoned run out of the high scores.
    await run.getByRole('button', { name: 'New game →' }).click()
    await unlock(run, 'high-pass')
    await run.reload()
    await run.getByRole('button', { name: 'New game', exact: true }).click()
    await run.getByRole('heading', { name: 'Start over?' }).waitFor({ timeout: 2000 })
    await run.screenshot({ path: shots + engine.name() + 'confirm.png' })
    await run.getByRole('button', { name: 'Keep my run' }).click()
    await run.getByText(/SAVED RUN \/ 16 HIGH PASS/).waitFor({ timeout: 2000 })
    await run.getByRole('button', { name: 'New game', exact: true }).click()
    await run.getByRole('button', { name: 'Erase and start →' }).click()
    await run.getByRole('heading', { name: 'Driving Miss Daisy' }).waitFor({ timeout: 2000 })
    const fresh = await run.evaluate(key => JSON.parse(localStorage.getItem(key)), runKey)
    if (fresh.furthest !== 'daisy' || fresh.helicopters !== 3) throw Error('Save not wiped')
    await run.reload()
    if ((await run.locator('#scores tbody tr').count()) !== 1) throw Error('Abandoned run recorded')
    if (errors.length) throw errors[0]
  } finally {
    await browser.close()
  }
}
