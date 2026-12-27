import test from 'node:test'
import assert from 'node:assert/strict'

import { checkoutReturnEvent, rememberCheckoutStart } from './checkoutFunnel.js'

function memoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  }
}

test('a paid return is reported once, with the tier and CTA that started it', () => {
  const storage = memoryStorage()
  rememberCheckoutStart('pro', 'start-pricing', storage)

  assert.deepEqual(checkoutReturnEvent('success', { storage, verifiedPayment: true }), {
    name: 'Checkout Completed',
    props: { tier: 'pro', location: 'start-pricing' },
  })
  // Reloading the success page must not count a second purchase.
  assert.equal(checkoutReturnEvent('success', { storage, verifiedPayment: true }), null)
})

test('a cancelled return is reported without clearing the pending checkout', () => {
  const storage = memoryStorage()
  rememberCheckoutStart('elite', 'start-final', storage)

  assert.deepEqual(checkoutReturnEvent('cancelled', { storage }), {
    name: 'Checkout Cancelled',
    props: { tier: 'elite', location: 'start-final' },
  })
  assert.equal(checkoutReturnEvent('cancelled', { storage }), null)
  // Trying again and paying still counts.
  assert.equal(checkoutReturnEvent('success', { storage, verifiedPayment: true })?.props.tier, 'elite')
})

test('a success return without a remembered checkout attempt is ignored', () => {
  assert.equal(checkoutReturnEvent('success', { storage: memoryStorage(), verifiedPayment: true }), null)
})

test('other values of ?checkout= are ignored', () => {
  const storage = memoryStorage()
  assert.equal(checkoutReturnEvent('pro', { storage }), null)
  assert.equal(checkoutReturnEvent(null, { storage }), null)
})

test('a forged success URL does not count without verified paid membership', () => {
  const storage = memoryStorage()
  rememberCheckoutStart('pro', 'start-pricing', storage)
  assert.equal(checkoutReturnEvent('success', { storage }), null)
  assert.equal(checkoutReturnEvent('success', { storage, verifiedPayment: true })?.name, 'Checkout Completed')
})

function withBlockedSessionStorage(run) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  let reads = 0
  try {
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      get() { reads++; throw new DOMException('Storage blocked by browser settings', 'SecurityError') },
    })
    run(() => reads)
  } finally {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else delete globalThis.sessionStorage
  }
}

test('blocked browser storage cannot interrupt the pricing button before sign-in or checkout', () => {
  withBlockedSessionStorage(() => {
    assert.doesNotThrow(() => rememberCheckoutStart('basic', 'pricing-card'))
  })
})

test('blocked browser storage cannot interrupt a verified return or emit untracked conversions', () => {
  withBlockedSessionStorage(() => {
    assert.equal(checkoutReturnEvent('success', { verifiedPayment: true }), null)
    assert.equal(checkoutReturnEvent('cancelled'), null)
  })
})

test('ordinary page views, plan handoffs and unverified returns do not read browser storage', () => {
  withBlockedSessionStorage(reads => {
    for (const status of [null, 'pro', 'success']) assert.equal(checkoutReturnEvent(status), null)
    assert.equal(reads(), 0)
    const storage = memoryStorage()
    rememberCheckoutStart('basic', 'pricing-card', storage)
    assert.equal(checkoutReturnEvent('success', { storage, verifiedPayment: true }).props.tier, 'basic')
    assert.equal(reads(), 0)
  })
})

test('read/write failures skip attribution and leave paid navigation independent of analytics', () => {
  const denied = () => { throw new Error('Storage unavailable') }
  const storage = memoryStorage()
  rememberCheckoutStart('elite', 'pricing-card', storage)
  const readOnly = { ...storage, setItem: denied }
  assert.doesNotThrow(() => rememberCheckoutStart('pro', 'pricing-card', readOnly))
  for (const broken of [readOnly, { ...storage, getItem: denied }, { ...storage, getItem: () => '{' }]) {
    assert.equal(checkoutReturnEvent('success', { storage: broken, verifiedPayment: true }), null)
    assert.equal(checkoutReturnEvent('cancelled', { storage: broken }), null)
  }
})
