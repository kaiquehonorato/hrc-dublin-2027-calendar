import { SiteQr } from './SiteQr'

interface PosterHeaderProps {
  isSample: boolean
  /** The live site's address: a QR code to it sits at the right (Phase 7). None while it is blank. */
  siteUrl: string | null
}

export function PosterHeader({ isSample, siteUrl }: PosterHeaderProps) {
  return (
    <header className="flex h-poster-header items-center justify-between">
      <div className="flex items-center gap-poster-pad">
        {/* The logo is white on black, as supplied (rule 6). In the light palette (white mode, A4 and A3 prints) it
            sits on a black badge: ink stays black there. */}
        <img
          src="/brand/hrc-dublin-logo.svg"
          alt="Hard Rock Cafe Dublin"
          className="h-poster-logo w-auto light:rounded-sm light:bg-ink light:p-poster-gap"
        />
        <div>
          <h1 className="font-display text-poster-title leading-none tracking-widest text-gold uppercase">
            2027 Business Calendar
          </h1>
          <p className="mt-poster-gap text-poster-subtitle text-bone/70">
            Hard Rock Cafe Dublin · Temple Bar
          </p>
        </div>
      </div>
      <div className="flex items-center gap-poster-pad">
        {isSample && (
          <p className="border border-gold px-poster-pad py-poster-gap font-display text-poster-small tracking-widest text-gold">
            SAMPLE DATA · not real events
          </p>
        )}
        {siteUrl && <SiteQr url={siteUrl} />}
      </div>
    </header>
  )
}
