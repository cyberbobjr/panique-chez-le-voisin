import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GameResult, resultOutcome } from '../shared/domain/feedback.ts'

test('a caught or timed-out run reports its own outcome, everything else counts as a win', () => {
  assert.equal(resultOutcome(GameResult.caught), 'caught')
  assert.equal(resultOutcome(GameResult.timeout), 'timeout')
  assert.equal(resultOutcome(GameResult.victory), 'win')
  assert.equal(resultOutcome(''), 'win')
})
