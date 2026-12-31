// CSS pixels keep thumb travel independent of the screen's pixel density.
export function joystick(x: number, y: number, radius: number) {
  const distance = Math.hypot(x, y)
  if (distance <= 2) return { x: 0, y: 0 }
  const full = Math.min(30, Math.max(20, radius))
  // Start walking immediately. Keep fine control below the noise threshold.
  const power =
    distance <= 12
      ? 0.22 + (distance - 2) * 0.03
      : Math.min(1, 0.52 + (0.48 * (distance - 12)) / (full - 12))
  return { x: (x / distance) * power, y: (y / distance) * power }
}
