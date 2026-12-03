interface PosterHeaderProps {
  isSample: boolean
}

export function PosterHeader({ isSample }: PosterHeaderProps) {
  return (
    <header className="flex h-poster-header items-center justify-between">
      <div className="flex items-center gap-poster-pad">
        <img
          src="/brand/hrc-dublin-logo.svg"
          alt="Hard Rock Cafe Dublin"
          className="h-poster-logo w-auto"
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
      {isSample && (
        <p className="border border-gold px-poster-pad py-poster-gap font-display text-poster-small tracking-widest text-gold">
          SAMPLE DATA · not real events
        </p>
      )}
    </header>
  )
}
