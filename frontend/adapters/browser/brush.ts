export const S = 40
export function brush(c: CanvasRenderingContext2D) {
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  const ink = '#201a32'
  function panel(x: number, y: number, w: number, h: number, color: string) {
    box(x + 2, y + 4, w, h, '#25163644')
    box(x, y, w, h, ink)
    box(x + 2, y + 2, w - 4, h - 4, color)
    box(x + 3, y + 2, w - 6, 3, '#ffffff4d')
    box(x + 3, y + h - 6, w - 6, 4, '#20072133')
  }
  function text(s: string, x: number, y: number, size = 24) {
    c.font = '900 ' + size + 'px system-ui'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.strokeStyle = ink
    c.strokeText(s, x, y)
    c.fillStyle = '#ffed84'
    c.fillText(s, x, y)
  }
  return { box, dot, ink, panel, text }
}
