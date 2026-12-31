export function bump(version, kind = 'patch') {
  const index = ['major', 'minor', 'patch'].indexOf(kind)
  if (index < 0 || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))
    throw Error('Invalid release')
  const parts = version.split('.').map(Number)
  parts[index]++
  if (!parts.every(Number.isSafeInteger)) throw Error('Version overflow')
  return parts.fill(0, index + 1).join('.')
}
