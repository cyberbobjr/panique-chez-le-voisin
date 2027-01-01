import {
  GameResult,
  MessageId,
  type Message,
  type Result,
} from '../domain/feedback.ts'
import { powers, objects, traps } from '../domain/catalog.generated.ts'
import type { DuoFrame } from '../domain/duo.ts'

// Frozen identifiers from saves and the original duo protocol. They must
// never follow edits to the French dictionary or reach the renderer.
const results: Record<Result, string> = {
  '': '',
  [GameResult.victory]: 'Toutes les pièces !',
  [GameResult.timeout]: 'Temps écoulé !',
  [GameResult.caught]: 'Attrapé !',
}
const fixed: Partial<Record<Message, string>> = {
  [MessageId.thanks]: 'Merci !',
  [MessageId.placed]: 'Piège posé !',
  [MessageId.seen]: 'Il te voit !',
  [MessageId.found]: 'Trouvé !',
  [MessageId.slip]: 'Glissade !',
  [MessageId.occupied]: 'Réception occupée !',
  [MessageId.ground]: 'RDC',
  'power.speed': 'Vitesse !',
  'power.disguise': 'Camouflage !',
  'power.magnet': 'Aimant !',
  'power.feather': 'Sans bruit !',
  'power.clock': '+15 s',
  'object.coin': '+1',
  'object.treasure': '+10',
  'object.key': 'Clé trouvée !',
  'object.treat': 'Friandise !',
  'object.chest': '+5 boutique !',
  'object.locked.chest': 'Cherche la clé !',
  'trap.peel': 'Banane !',
  'trap.web': 'Ça colle !',
  'object.vent': 'Passage secret !',
}
const messages = new Map<string, Message>()
function register(key: Message) {
  messages.set(key, key)
  const legacy = fixed[key]
  if (legacy) messages.set(legacy, key)
}
for (const key of Object.values(MessageId)) register(key)
for (const { id } of Object.values(powers)) register(`power.${id}`)
for (const item of Object.values(objects)) {
  if (item.effect !== 'hide' && item.effect !== 'stairs')
    register(`object.${item.id}`)
  if (item.effect === 'chest') register(`object.locked.${item.id}`)
}
for (const trap of Object.values(traps))
  if (trap.source !== 'soap') register(`trap.${trap.id}`)
export function readMessage(value: string): Message {
  if (/^Étage \d+$/.test(value)) return MessageId.floor
  return messages.get(value) ?? ''
}
export function legacyMessage(message: Message, z: number) {
  return message === MessageId.floor
    ? 'Étage ' + z
    : (fixed[message] ?? message)
}
export function encodeFrame(frame: DuoFrame) {
  const { self } = frame
  return {
    ...frame,
    self: {
      ...self,
      result: results[self.result],
      message: legacyMessage(self.message, self.z),
    },
  }
}
export function decodeFrame(frame: ReturnType<typeof encodeFrame>): DuoFrame {
  const { self } = frame
  const result =
    Object.values(GameResult).find(
      (key) => self.result === results[key] || self.result === key,
    ) ?? ''
  return {
    ...frame,
    self: { ...self, result, message: readMessage(self.message) },
  }
}
