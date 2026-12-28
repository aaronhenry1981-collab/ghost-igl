import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { findOperatorLoadout, operatorContextUrl } from './loadoutFlow.js'
import R6_LOADOUTS from '../data/games/r6/loadouts.js'

const LOADOUTS = {
  hard_breach: {
    name: 'Hard Breach',
    operators: [{ name: 'Thermite', primary: '556xi' }, { name: 'Ace', primary: 'AK-12' }],
  },
  intel: {
    name: 'Intel',
    operators: [{ name: 'Valkyrie', primary: 'MPX' }],
  },
}

test('findOperatorLoadout matches an operator without case sensitivity', () => {
  const result = findOperatorLoadout(LOADOUTS, 'therMITE')
  assert.equal(result.sectionId, 'hard_breach')
  assert.equal(result.operator.primary, '556xi')
})

test('findOperatorLoadout returns null for an operator without a curated loadout', () => {
  assert.equal(findOperatorLoadout(LOADOUTS, 'Montagne'), null)
})

test('operatorContextUrl carries only defined round context', () => {
  assert.equal(
    operatorContextUrl('Thermite', { map: 'bank', site: 'ceo', side: 'attack' }),
    '/loadouts?operator=Thermite&map=bank&site=ceo&side=attack',
  )
  assert.equal(operatorContextUrl('Ace'), '/loadouts?operator=Ace')
})

test('Thermite uses verified weapon choices without obsolete optic claims', () => {
  // Ubisoft's current Thermite operator page lists the 556xi, 5.7 USG,
  // M45 MEUSOC, smoke and stun grenades. Avoid unverified zoom numbers.
  const { operator } = findOperatorLoadout(R6_LOADOUTS, 'Thermite')
  assert.equal(operator.primary, '556xi (assault rifle)')
  assert.equal(operator.secondary, '5.7 USG or M45 MEUSOC')
  assert.match(operator.why, /556xi/)
  assert.match(operator.why, /Stun grenades/)
  assert.doesNotMatch(`${operator.primary} ${operator.why}`, /\b\d+(?:\.\d+)?\s*[x×]\b/i)
})

test('archived static Thermite card agrees with the interactive loadout', () => {
  const { operator } = findOperatorLoadout(R6_LOADOUTS, 'Thermite')
  const html = readFileSync(new URL('../../public/games/r6/loadouts.html', import.meta.url), 'utf8')
  const card = html.match(/<span class="row-val">Thermite<\/span>[\s\S]*?(?=<div class="row">)/)?.[0]
  assert.ok(card, 'Thermite card is present')
  for (const value of [operator.primary, operator.secondary, operator.why]) {
    assert.ok(card.includes(`<span class="row-val">${value}</span>`), value)
  }
  assert.doesNotMatch(card, /1\.5x|4x scope|Desert Eagle/)
})
