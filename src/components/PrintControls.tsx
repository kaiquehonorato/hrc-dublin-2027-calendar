import { PAPERS, PAPER_OPTION_LABEL, pageLabel, type PageSetup, type Paper } from '../views/print'
import { BUTTON } from './formStyles'

interface PrintControlsProps {
  /** The paper the current view prints on. */
  setup: PageSetup
  /** Only the Year view lets you choose the paper (A4, A3 or the A1 poster). */
  canChoosePaper: boolean
  onPaperChange: (paper: Paper) => void
  onPrint: () => void
}

/** The Print button and the paper it prints on. Never printed itself. */
export function PrintControls({ setup, canChoosePaper, onPaperChange, onPrint }: PrintControlsProps) {
  return (
    <div className="ml-auto flex items-center gap-2 print:hidden">
      {canChoosePaper ? (
        <select
          aria-label="Paper"
          value={setup.paper}
          onChange={(event) => onPaperChange(event.target.value as Paper)}
          className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold"
        >
          {PAPERS.map((paper) => (
            <option key={paper} value={paper}>
              {PAPER_OPTION_LABEL[paper]}
            </option>
          ))}
        </select>
      ) : (
        <span id="print-paper" className="text-sm text-bone/70">
          {pageLabel(setup)}
        </span>
      )}
      <button
        type="button"
        aria-describedby={canChoosePaper ? undefined : 'print-paper'}
        onClick={onPrint}
        className={BUTTON}
      >
        Print
      </button>
    </div>
  )
}
