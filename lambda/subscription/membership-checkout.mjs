import crypto from 'node:crypto'

const MONTHLY_PRICES = new Map([
  ['basic', 'price_1UqRGoJNddvjgWcg7SDZvRQ1'],
  ['pro', 'price_1UqREUJNddvjgWcgSPPPUCMI'],
  ['elite', 'price_1UqREVJNddvjgWcgnubdPiBJ'],
  ['champion', 'price_1UqREVJNddvjgWcg0eHRdWKH'],
])

export function resolveMembershipOffer(tier, env = process.env) {
  const key = String(tier || '').trim().toLowerCase()
  if (!MONTHLY_PRICES.has(key)) return null
  const override = env['RECON_V2_' + key.toUpperCase() + '_PRICE_ID']
  const priceId = override || (/^[rs]k_test_/.test(env.STRIPE_SECRET_KEY || '') ? null : MONTHLY_PRICES.get(key))
  return priceId ? { tier: key, priceId, trialDays: 0, founding: false } : null
}

export function membershipIntegrationIdentifier(attemptKey) {
  const letters = Array.from(Buffer.from(attemptKey.slice(0, 16), 'hex'), (byte) => String.fromCharCode(97 + (byte % 26))).join('')
  return `recon6_membership_${letters}`
}

export function membershipIdempotencyKey(subject, tier, nowMs = Date.now()) {
  const fiveMinuteBucket = Math.floor(nowMs / 300000)
  return crypto.createHash('sha256').update(`recon6-monthly-v2:${subject}:${tier}:${fiveMinuteBucket}`).digest('hex')
}
