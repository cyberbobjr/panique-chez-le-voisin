import { GameMode } from '../../shared/domain/modes.ts'
import { defaults } from '../../shared/domain/rules.ts'
import { originalLayout } from '../../shared/domain/layout.ts'
import { newNeighborhood } from '../../shared/domain/neighborhood.ts'
import { newSpecial } from '../../shared/domain/owner.ts'
import { newFeats } from '../../shared/domain/feats.ts'
import { SCHEMA, type SaveFile } from './snapshot-format.ts'

// Raw JSON from storage, before migration. Checked by the restore step.
type Legacy = { schema: number; game: any; layout?: unknown }
type Step = (save: Legacy) => Legacy

const isRecord = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

// Saves up to 1.6.0 only had a raccoon.
const withAnimal = (game: any) =>
  game.animal === undefined ? { ...game, animal: 0 } : game

// Schema 1 had no rules. 1.9.1 then used the default rules.
const toV2: Step = (save) => ({
  ...save,
  schema: 2,
  game: { ...save.game, rules: defaults },
})

// Schema 2 had no feats, kit or prop state. Props stay on the house
// generated from the seed, see restore.
const toV3: Step = (save) => ({
  ...save,
  schema: 3,
  game: {
    ...save.game,
    feats: newFeats(),
    kit: { box: false, toy: false, soap: false, treat: false },
  },
})

// Schema 3 had no owner state, no album and no treat in the kit. 1.9.1 reset
// owners to the classic resident and started a house without its neighbors.
const toV4: Step = (save) => {
  const { owners } = save.game
  if (!Array.isArray(owners) || !owners.every(isRecord))
    throw Error('Invalid save')
  return {
    ...save,
    schema: 4,
    game: {
      ...save.game,
      started: false,
      wonRecorded: false,
      kit: { ...save.game.kit, treat: false },
      neighborhood: newNeighborhood(),
      owners: owners.map((owner) => ({
        ...owner,
        kind: 'classic',
        special: newSpecial(),
      })),
    },
  }
}

// Schema 4 did not store the mode. It comes from the round and the difficulty.
const toV5: Step = (save) => ({
  ...save,
  schema: 5,
  game: {
    ...save.game,
    mode: save.game.round ? GameMode.Challenge : save.game.difficulty,
    generator: 1,
  },
})

const steps: Record<number, Step> = { 1: toV2, 2: toV3, 3: toV4, 4: toV5 }

// Runs the chain of migrations from the saved schema up to the current one.
// Returns the schema the save was written with, because the house state it
// stores depends on it.
export function migrate(raw: unknown): { origin: number; file: SaveFile } {
  if (!isRecord(raw)) throw Error('Invalid save')
  const origin = raw.schema as number
  if (!Number.isInteger(origin) || origin < 1 || origin > SCHEMA)
    throw Error('Invalid save')
  const start: Legacy = {
    schema: origin,
    game: withAnimal(raw.game),
    layout: raw.layout === undefined ? originalLayout : raw.layout,
  }
  let save = start
  for (let v = origin; v < SCHEMA; v++) save = steps[v](save)
  return { origin, file: save as SaveFile }
}
