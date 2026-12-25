import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { createServer } from 'vite'
const require = createRequire(import.meta.url)
const puppeteer = require(process.env.RECON_TEST_BROWSER_MODULE || 'puppeteer-core')
const server = await createServer({configFile: resolve('review-tests/mobile/fixture.vite.mjs')})
await server.listen()
const origin = server.resolvedUrls.local[0].replace(/\/$/, '').replace('localhost','127.0.0.1')
let browser, page
try {
 browser=await puppeteer.launch({executablePath:process.env.RECON_TEST_CHROME || '/usr/bin/google-chrome',headless:true,pipe:true,args:['--no-sandbox','--disable-dev-shm-usage']})
 page=await browser.newPage()
 await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1})
 await page.setRequestInterception(true)
 page.on('pageerror', error => console.error('Browser error', error.message))
 page.on('request', request => {
  const url=request.url()
  return (url.startsWith(origin+'/')||url.startsWith('data:')||url.startsWith('blob:'))?request.continue():request.abort()
 })
 const text = async s => page.waitForFunction(t=>document.body.innerText.toLowerCase().includes(t.toLowerCase()),{timeout:20000},s)
 const click = async label => {
  const handle=await page.waitForFunction(t=>Array.from(document.querySelectorAll('button,a')).find(el=>el.textContent.trim()===t && el.getClientRects().length && !el.disabled),{timeout:20000},label)
  const button=handle.asElement();await button.scrollIntoView();
  await button.click()
 }
 await page.goto(origin+'/vod?demo=1')
 await text('SAMPLE')
 const counts=()=>page.evaluate(async()=>await (await fetch('/__recon_qa/counts')).json())
 assert.equal((await counts()).reviews,0)
 await page.goto(origin+'/__recon_qa/begin')
 await click('Start Basic')
 await text('Basic $1.99 per month')
 await click('Confirm fixture payment')
 await text('Choose a screenshot')
 assert.equal(new URL(page.url()).pathname,'/vod')
 const input=await page.$('input[type=file][accept^="image/png"]')
 assert.ok(input)
 const chooser=page.waitForFileChooser()
 await click('Choose a screenshot')
 const files=await chooser
 await files.accept([resolve('public/favicon-32.png')])
 await click('Review this round')
 await text('Retry saving review')
 await click('Retry saving review')
 await click('Open my next drill')
 await text('Your next drill')
 await page.reload()
 await text('Your next drill')
 const drill=await page.$eval('[aria-label="Next drill"] p',el=>el.textContent)
 assert.equal(drill,'In the next custom round, name the room shown on your HUD and check your callout against the map.')
 assert.deepEqual(await counts(),{reviews:1,writes:2,saveCount:1})
 console.log('Mobile 390x844 passed: free sample, Basic checkout return, image picker, one review, save retry, restored next drill.')
} catch (error) {
 console.error('Fixture page:', page?.url(), (await page?.evaluate(()=>document.body.innerText).catch(()=>''))?.slice(-1400));throw error
} finally {await browser?.close();await server.close()}

