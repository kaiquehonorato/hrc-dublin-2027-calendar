interface PrintHeaderProps {
  /** The view and its dates, e.g. "June 2027". */
  title: string
  /** What is hidden and when it was printed. */
  scope: string
}

/**
 * Only on paper: the first lines of every print. It names the view and its
 * dates, what the switches hide, and the print date. Kept under 12 mm high,
 * the room print.css leaves above the poster.
 */
export function PrintHeader({ title, scope }: PrintHeaderProps) {
  return (
    <div className="mb-2 hidden border-b border-line pb-1 print:block">
      <p className="font-display text-base uppercase tracking-widest text-gold">{`HRC Dublin 2027 · ${title}`}</p>
      <p className="text-xs text-bone/70">{scope}</p>
    </div>
  )
}
