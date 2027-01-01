// Only authoring tools read these types. Runtime catalogs contain plain data.
type TranslationKey = `${string}.${string}`
type Translation = Record<string, string>
type Name = { name: TranslationKey }
type Icon = { icon: string; sprite?: 'toy' | 'alarm' | 'soap' | 'box' }
type Shop = { price: number }
type Character =
  | 'classic'
  | 'sleeper'
  | 'detective'
  | 'athlete'
  | 'grandma'
  | 'handyman'
  | 'dog'
type Duration = readonly [value: number, min: number, max: number]
type Behavior<
  B extends Character,
  P extends string,
  T extends string,
  K extends string,
> = {
  behavior: B
  phases: readonly P[]
  timing: Record<T, Duration>
  tuning: Record<K, number>
}
type Neighbor = {
  role: 'owner' | 'tracker'
  weights: Record<'easy' | 'normal' | 'hard' | 'challenge', number>
  from: number
  fast: boolean
} & (
  | Behavior<'classic', never, never, never>
  | Behavior<
      'sleeper',
      'sleep' | 'wake',
      'sleep',
      'awake' | 'wake' | 'sneakRadius'
    >
  | Behavior<'detective', 'track', 'tracks', 'trackRange' | 'quietLife'>
  | Behavior<
      'athlete',
      'ready' | 'sprint' | 'recover',
      'sprint' | 'recovery',
      'ready' | 'sprintFactor' | 'recoveryFactor'
    >
  | Behavior<
      'grandma',
      'inspect',
      'inspection',
      'grandmaFactor' | 'inspectCooldown'
    >
  | Behavior<'handyman', 'repair', 'repair', 'reach'>
  | Behavior<
      'dog',
      'patrol' | 'sniff' | 'bark' | 'eat' | 'sleep' | 'wake',
      'scent',
      | 'scentRange'
      | 'bark'
      | 'barkCooldown'
      | 'dogRange'
      | 'dogSpeed'
      | 'sniffSpeed'
      | 'treatRadius'
      | 'eat'
    >
)
type House = {
  choice: number
  weight: number
  cycle: number
  sleepDog: boolean
  recipe: readonly (string | readonly string[])[]
  powers: readonly string[]
  web: boolean
  extras: number
}
type EventStyle = 'blackout' | 'rain' | 'dog' | 'clean' | 'party'
type Cycle = {
  cycle: { warning: number; active: number | 'barrier'; recovery: number }
}
type Audible = { noise: number; pulse: number }
type DeviceStrategy =
  | {
      effect: 'vacuum' | 'car'
      placement: 'line'
      speed: number
      bump: number
      immunity: number
    }
  | ({ effect: 'gate' | 'bridge'; placement: 'barrier' } & Cycle)
  | ({ effect: 'creak'; placement: 'single' } & Audible)
  | { effect: 'belt'; placement: 'line'; boost: number }
  | ({ effect: 'sensor'; placement: 'sensor'; clearance: number } & Audible)
  | { effect: 'passage'; placement: 'passage'; gap: number }
  | ({ effect: 'armor'; placement: 'single'; fall: number } & Audible)
  | { effect: 'wet' | 'tunnel'; placement: 'line' }
  | ({
      effect: 'jet'
      placement: 'jet'
      gap: number
      immunity: number
      pulse: number
    } & Cycle)
  | { effect: 'chocolate'; placement: 'single'; sticky: number }
  | { effect: 'flour'; placement: 'single' }
  | ({ effect: 'train'; placement: 'line' } & Cycle)
  | { effect: 'spring'; placement: 'line'; jump: number }
type Device = DeviceStrategy['effect']
type Mechanism = DeviceStrategy & {
  eligible: readonly string[]
  length: readonly [number, number]
  phases: readonly (
    'idle' | 'warning' | 'active' | 'recovery' | 'open' | 'fallen'
  )[]
  sound: Device
}
type Power = {
  token: string
  seconds: number
  eligible: readonly string[]
  effect:
    | { timer: 'speed'; speed: number; hearing: number }
    | { timer: 'ghost' | 'silence' }
    | { timer: 'magnet'; range: number }
    | { instant: 'clock' }
}
type Trap = { trigger: 'contact' } & (
  | {
      effect: 'slow'
      source: 'floor'
      target: 'player'
      consume: 'first'
      repair: false
      lifetime: 'contact'
      speed: number
      seconds: number
      gap: number
      baseCount: number
    }
  | ({ effect: 'slip'; target: 'owner' } & (
      | {
          source: 'banana'
          consume: 'first'
          repair: 'peel' | false
          lifetime: 'contact'
          use: 'dropPeel'
          inventory: 'bananas'
        }
      | {
          source: 'soap'
          consume: 'perOwner'
          repair: 'puddle' | false
          lifetime: number
          use: 'spreadSoap'
          pickup: 'takeSoap'
          inventory: 'soap'
        }
    ))
)
type Prop = { sound: 'action' | 'bonus' | 'pop' } & (
  | {
      effect: 'tv'
      use: 'turnOnTv'
      repair: 'screen' | false
      trigger: 'immediate'
      target: 'owner'
      wake: number
      seconds: number
    }
  | {
      effect: 'alarm'
      use: 'setAlarm'
      repair: 'ring' | false
      trigger: 'delayed'
      target: 'owner'
      wake: number
      seconds: number
    }
  | {
      effect: 'toy'
      use: 'dropToy'
      pickup: 'takeToy'
      inventory: 'toy'
      repair: 'decoy' | false
      trigger: 'sight'
      target: 'owner'
      seconds: number
    }
  | {
      effect: 'door'
      use: 'closeDoor'
      repair: 'closed' | false
      trigger: 'block'
      target: 'all'
      seconds: number
    }
  | {
      effect: 'box'
      use: 'wearBox'
      release: 'leaveBox'
      inventory: 'box'
      repair: false
      trigger: 'conceal'
      target: 'player'
      speed: number
      visible: number
      seconds: 0
    }
)
type Objective = {
  signal: 'score' | 'hides' | 'escapes' | 'tricks' | 'treasures' | 'traps'
  threshold: number
}
type Award = { threshold: number } & (
  | ({ scope: 'feat' } & Objective)
  | {
      scope: 'house'
      signal:
        | 'tiptoe'
        | 'noTracks'
        | 'outRun'
        | 'unseen'
        | 'worksite'
        | 'goodDog'
        | 'quietFloor'
        | 'sleepDog'
        | 'laser'
        | 'royal'
        | 'armor'
        | 'fish'
        | 'flour'
        | 'train'
        | 'jump'
        | 'pockets'
        | 'birthday'
    }
  | {
      scope: 'profile'
      signal:
        | 'coin'
        | 'hide'
        | 'vent'
        | 'slip'
        | 'chest'
        | 'night'
        | 'clear'
        | 'challenge'
        | 'district'
        | 'pair'
        | 'chocolate'
        | 'stars'
        | 'surprise'
        | 'explorer'
    }
)
type Definition<G, A, T = Name> = { game: G; art: A; text: T }
interface Groups {
  neighbors: Definition<
    Neighbor,
    { style: Character },
    Name & {
      trait: TranslationKey
      tip: TranslationKey
      sleepDog?: TranslationKey
    }
  >
  houses: Definition<
    House,
    {
      style: 'wood' | 'metal' | 'stone' | 'water' | 'pastry' | 'blocks'
      badge: 'house' | 'castle'
      color: string
      displays: readonly (
        | 'robot'
        | 'blocks'
        | 'shield'
        | 'flower'
        | 'fish'
        | 'cake'
        | 'sack'
        | 'roller'
        | 'bowl'
        | 'biscuits'
        | 'bear'
        | 'track'
        | 'gift'
        | 'car'
      )[]
      planks: readonly string[]
      wall: string
      paint: string
      emblem: 'flower' | 'robot' | 'shield' | 'fish' | 'cake' | 'bear'
    }
  >
  animals: Definition<Shop, { style: 0 | 1 | 2 | 3 | 4 | 5 }>
  costumes: Definition<
    Shop,
    {
      style: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
      dance: readonly [string, string]
      duration: number
    }
  >
  awards: Definition<Award, {}, Name & { tip: TranslationKey }>
  missions: Definition<Objective, {}>
  'power-ups': Definition<Power, Icon>
  traps: Definition<Trap, Icon, Record<string, TranslationKey>>
  mischief: Definition<Prop, Icon, Record<string, TranslationKey>>
  mechanisms: Definition<
    Mechanism,
    { style: Device },
    Record<string, TranslationKey> & { tip: TranslationKey }
  >
  events: Definition<
    {
      effect: EventStyle
      excludeFast: boolean
      maxOwners: number
      firstTier: number
      duration: number | 'duration'
      reward: boolean
      sound: 'bonus' | 'pop'
    },
    { style: EventStyle },
    Name & { tip: TranslationKey }
  >
  objects: Definition<
    {
      effect:
        | 'coin'
        | 'key'
        | 'treat'
        | 'chest'
        | 'treasure'
        | 'hide'
        | 'vent'
        | 'stairs'
      reward: number
      count?: number
    },
    Icon,
    Record<string, TranslationKey>
  >
}
export type Entry<F extends keyof Groups> = {
  id: string
  slot: number
  translations?: Record<TranslationKey, Translation>
} & Groups[F]
