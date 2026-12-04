import { useMemo } from 'react'
import { encode } from 'uqr'
import { siteHost } from '../../data/site'
import { qrPath } from './qrPath'

interface SiteQrProps {
  /** The live site's address (VITE_SITE_URL). */
  url: string
}

/**
 * The QR code to the live calendar, at the poster header's right (Phase 7).
 * Ink modules on a white square (the `qr` token) on screen and on every paper,
 * with a 2-module quiet zone: phones read dark on light. Error correction M
 * still reads with a smudge. At A1 the code is about 4 cm across.
 */
export function SiteQr({ url }: SiteQrProps) {
  const code = useMemo(() => encode(url, { ecc: 'M', border: 2 }), [url])
  return (
    <figure className="flex h-poster-logo items-center gap-poster-gap">
      <figcaption className="text-right font-display text-poster-small leading-tight tracking-widest text-bone/70 uppercase">
        Live calendar
        <br />
        <span className="font-sans normal-case tracking-normal">{siteHost(url)}</span>
      </figcaption>
      <svg
        role="img"
        aria-label={`QR code for ${url}`}
        viewBox={`0 0 ${code.size} ${code.size}`}
        shapeRendering="crispEdges"
        className="h-full w-auto bg-qr fill-ink"
      >
        <path d={qrPath(code.data)} />
      </svg>
    </figure>
  )
}
