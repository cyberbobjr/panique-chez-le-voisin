export function check(valid: unknown): asserts valid {
  if (!valid) throw Error('Invalid save')
}

// Copies the primitive fields of target from source, rejecting any mismatch.
export function scalars(target: object, source: object) {
  const from = source as Record<string, unknown>
  for (const [k, v] of Object.entries(target)) {
    if (!['number', 'string', 'boolean'].includes(typeof v)) continue
    const saved = from[k]
    check(
      typeof v === typeof saved &&
        (typeof v !== 'number' || Number.isFinite(saved)),
    )
    Reflect.set(target, k, saved)
  }
}
