import test from 'node:test'
import assert from 'node:assert/strict'
import { situationPlan } from './operatorTraining.js'

const sides = ['attack', 'defense']
const counts = [1, 2, 3, 4, 5]

for (const side of sides) {
  for (const ours of counts) {
    for (const theirs of counts) {
      const state = ours === theirs ? 'even' : ours > theirs ? 'advantage' : ours === 1 ? 'clutch' : 'disadvantage'
      for (const planted of [false, true]) {
        test(`${side} ${ours}v${theirs} ${planted ? 'planted' : 'unplanted'}`, () => {
          const result = situationPlan({ ours, theirs, side, planted })
          assert.equal(result.label, `${ours}v${theirs}`)
          assert.equal(result.state, state)
          assert.ok(result.actions.length > 0)
          assert.deepEqual(situationPlan({ ours: String(ours), theirs: String(theirs), side, planted }), result)
          if (planted) {
            assert.match(result.headline, /defuser planted/i)
            assert.doesNotMatch(result.actions.join(' '), /finish the site setup|assign breach|split the execute|force their execute|use the body advantage to plant|prioritize a plant|let the round clock/i)
            assert.match(result.actions.join(' '), side === 'attack' ? /defuser/i : /disable the defuser/i)
            assert.notDeepEqual(result, situationPlan({ ours, theirs, side, planted: false }))
            if (ours === 1) assert.doesNotMatch(result.actions.join(' '), /together|pairs|trade with|assign one/i)
          } else {
            assert.doesNotMatch(result.headline, /defuser planted/i)
            if (ours === 5 && theirs === 5 && side === 'defense') assert.ok(result.actions.includes('Finish the site setup.'))
            if (ours === 5 && theirs === 5 && side === 'attack') assert.ok(result.actions.includes('Drone two connected rooms.'))
          }
        })
      }
    }
  }
}

const invalid = [0, 6, -1, 2.5, NaN, Infinity, -Infinity, '', ' ', '6', '0', '2.5', 'abc', '0x3', null, undefined, true, [], {}]
for (const side of sides) {
  for (const planted of [false, true]) {
    for (const field of ['ours', 'theirs']) {
      test(`${side} ${planted ? 'planted' : 'unplanted'} invalid ${field} suppresses advice`, () => {
        for (const value of invalid) {
          const result = situationPlan({ ours: 5, theirs: 5, side, planted, [field]: value })
          assert.equal(result.state, 'invalid', `invalid ${field}: ${String(value)}`)
          assert.equal(result.label, 'Count not confirmed')
          assert.match(result.headline, /whole numbers from 1 to 5/)
          assert.deepEqual(result.actions, [])
          assert.deepEqual(result.invalidFields, [field])
        }
      })
    }
  }
}

test('both unconfirmed counts are flagged together', () => {
  assert.deepEqual(situationPlan({ ours: '', theirs: 6 }).invalidFields, ['ours', 'theirs'])
})
