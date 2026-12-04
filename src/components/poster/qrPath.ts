/**
 * An SVG path for a QR code's dark modules: one rectangle per run of dark
 * modules in a row, in module units (the SVG's viewBox is the code's size).
 * One path instead of hundreds of <rect>s keeps the PDF small and sharp.
 */
export function qrPath(modules: readonly (readonly boolean[])[]): string {
  const parts: string[] = []
  modules.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!row[x]) {
        x += 1
        continue
      }
      const start = x
      while (x < row.length && row[x]) x += 1
      parts.push(`M${start} ${y}h${x - start}v1h-${x - start}z`)
    }
  })
  return parts.join('')
}
