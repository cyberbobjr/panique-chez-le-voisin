import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../shared/domain/game.ts'
import { Duo } from '../shared/domain/duo.ts'
import { defaults } from '../shared/domain/rules.ts'
import { GameResult, MessageId } from '../shared/domain/feedback.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
import {
  encodeFrame,
  decodeFrame,
} from '../shared/application/feedback-codec.ts'
import { setLanguage, t } from '../frontend/adapters/browser/i18n.ts'

test('existing checkpoint notifications survive a language change and round trip', () => {
  const data = JSON.parse(encode(new Game({ difficulty: 1, seed: 63 })))
  for (const [old, key] of [
    ['Merci !', MessageId.thanks],
    ['Réception occupée !', MessageId.occupied],
    ['RDC', MessageId.ground],
    ['+10', 'object.treasure'],
    ['+1', 'object.coin'],
    ['+15 s', 'power.clock'],
    ['Banane !', 'trap.peel'],
    ['Clé trouvée !', 'object.key'],
    ['Cherche la clé !', 'object.locked.chest'],
  ]) {
    data.game.message = old
    const saved = JSON.stringify(data)
    const game = decode(saved)
    assert.equal(game.message, key)
    setLanguage('en')
    assert.ok(t(game.message))
    assert.equal(encode(game), saved)
  }
  data.game.message = 'unknown'
  assert.equal(decode(JSON.stringify(data)).message, '')
})

test('co-op uses the established protocol while the simulation and UI consume stable IDs', () => {
  const duo = new Duo(1, defaults)
  const player = duo.players[0]
  player.z = 1
  player.notify(MessageId.floor)
  for (const [key, legacy] of [
    [GameResult.victory, 'Toutes les pièces !'],
    [GameResult.caught, 'Attrapé !'],
    [GameResult.timeout, 'Temps écoulé !'],
  ]) {
    player.result = key
    const frame = duo.frame(0)
    const wire = encodeFrame(frame)
    assert.equal(wire.self.result, legacy)
    assert.equal(wire.self.message, 'Étage 1')
    assert.equal(frame.self.result, key)
    assert.deepEqual(decodeFrame(wire), frame)
    assert.deepEqual(decodeFrame(frame), frame)
    setLanguage('en')
    assert.notEqual(t(decodeFrame(wire).self.result), legacy)
    assert.deepEqual(encodeFrame(frame), wire)
  }
})
