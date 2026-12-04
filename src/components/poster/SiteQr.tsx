import { useMemo } from 'react'
import { encode } from 'uqr'
import { siteHost } from '../../data/site'
import { qrPath } from './qrPath'

/** Modules of white around the code: the QR standard's minimum. */
const QUIET_ZONE = 4

interface SiteQrProps {
  /** The live site's address (VITE_SITE_URL). */
  url: string
}

/**
 * The QR code to the live calendar, at the poster header's right (Phase 7).
 * Ink modules on a white square (the `qr` token) on screen and on every paper:
 * phones read dark on light. The white quiet zone is the 4 modules the QR
 * standard asks for (Phase 8; it was 2), because the black poster starts right
 * outside it. Error correction M still reads with a smudge. At A1 the code is
 * about 4 cm across.
 */
export function SiteQr({ url }: SiteQrProps) {
  const code = useMemo(() => encode(url, { ecc: 'M', border: QUIET_ZONE }), [url])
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
