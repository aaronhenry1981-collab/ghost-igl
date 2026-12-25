import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  membershipIdempotencyKey,
  membershipIntegrationIdentifier,
  resolveMembershipOffer,
} from './membership-checkout.mjs'

test('current monthly offers select the four live price records without a trial', () => {
  const expected = {
    basic: 'price_1UqRGoJNddvjgWcg7SDZvRQ1', pro: 'price_1UqREUJNddvjgWcgSPPPUCMI',
    elite: 'price_1UqREVJNddvjgWcgnubdPiBJ', champion: 'price_1UqREVJNddvjgWcg0eHRdWKH',
  }
  for (const [tier, priceId] of Object.entries(expected)) {
    assert.deepEqual(resolveMembershipOffer(tier), { tier, priceId, trialDays: 0, founding: false })
  }
  for (const value of ['free', 'unknown', 'constructor']) assert.equal(resolveMembershipOffer(value), null)
})

test('integration identifier has Stripe-required eight-letter suffix', () => {
  const id = membershipIntegrationIdentifier(membershipIdempotencyKey('test-user', 'basic', 0))
  assert.match(id, /^recon6_membership_[a-z]{8}$/)
})

test('double clicks share one five-minute idempotency key', () => {
  const first = membershipIdempotencyKey('sub-123', 'pro', 1_800_000)
  const retry = membershipIdempotencyKey('sub-123', 'pro', 1_800_001)
  const otherTier = membershipIdempotencyKey('sub-123', 'elite', 1_800_001)
  assert.equal(first, retry)
  assert.notEqual(first, otherTier)
})

test('membership, usage and portal returns use BrowserRouter URLs', async () => {
  const [subscription, template] = await Promise.all([
    readFile(new URL('./index.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../../aws/template.yaml', import.meta.url), 'utf8'),
  ])
  assert.doesNotMatch(subscription, /\/\#\/(?:account)?/)
  assert.doesNotMatch(template, /\/\#\/account/)
  assert.match(subscription, /success_url: `\$\{SITE_URL\}\/account\?checkout=success&session_id=\{CHECKOUT_SESSION_ID\}`/)
  assert.match(template, /PORTAL_RETURN_URL: !Sub https:\/\/\$\{DomainName\}\/account/)
})
