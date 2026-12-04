import { describe, expect, it } from 'vitest'
import { NO_FILTERS } from '../domain/filters'
import { hiddenLabels, isPrintable, pageCss, pageLabel, pageSetup, printScope, printTitle } from './print'
import { DEFAULT_VIEW_STATE, changeMonth, changeWeek, openDay, type ViewState } from './viewState'

describe('pageSetup', () => {
  it('prints the Day view on A4 portrait, and Week, Month and Training on A4 landscape', () => {
    expect(pageSetup('day', 'A3')).toEqual({ paper: 'A4', orientation: 'portrait' })
    for (const view of ['week', 'month', 'training'] as const) {
      expect(pageSetup(view, 'A3')).toEqual({ paper: 'A4', orientation: 'landscape' })
    }
  })

  it('prints the Year on the chosen paper, landscape', () => {
    expect(pageLabel(pageSetup('year', 'A4'))).toBe('A4 landscape')
    expect(pageLabel(pageSetup('year', 'A3'))).toBe('A3 landscape')
    expect(pageLabel(pageSetup('year', 'A1'))).toBe('A1 landscape')
    expect(pageSetup('month', 'A1')).toEqual({ paper: 'A4', orientation: 'landscape' })
  })

  it('has no Print button on the Dashboard', () => {
    expect(isPrintable('dashboard')).toBe(false)
    expect(isPrintable('training')).toBe(true)
  })
})

describe('pageCss', () => {
  it('writes the @page rule and the printable height', () => {
    expect(pageCss({ paper: 'A4', orientation: 'landscape' })).toBe(
      '@media print {\n  @page { size: A4 landscape; margin: 10mm; }\n  :root { --print-area-height: 190mm; }\n}',
    )
    expect(pageCss({ paper: 'A3', orientation: 'landscape' })).toContain('--print-area-height: 277mm')
    expect(pageCss({ paper: 'A4', orientation: 'portrait' })).toContain('--print-area-height: 277mm')
  })

  it('gives A1 in millimetres, as CSS has no A1 keyword (Phase 7)', () => {
    expect(pageCss({ paper: 'A1', orientation: 'landscape' })).toBe(
      '@media print {\n  @page { size: 841mm 594mm; margin: 10mm; }\n  :root { --print-area-height: 574mm; }\n}',
    )
  })

  it('applies only in print, so a screen-media PDF keeps its own paper (R5V)', () => {
    expect(pageCss({ paper: 'A3', orientation: 'landscape' })).toMatch(/^@media print \{[^]*@page[^]*\}$/)
  })
})

describe('printTitle', () => {
  it('names the view and its dates', () => {
    const june: ViewState = changeMonth(DEFAULT_VIEW_STATE, 5)
    expect(printTitle(DEFAULT_VIEW_STATE)).toBe('Year 2027')
    expect(printTitle({ ...june, view: 'month' })).toBe('June 2027')
    expect(printTitle({ ...changeWeek(june, '2027-06-09'), view: 'week' })).toBe('Week of 7 June 2027')
    expect(printTitle(openDay(june, '2027-06-12'))).toBe('Saturday 12 June 2027')
    expect(printTitle({ ...june, view: 'training' })).toBe('Training · June 2027')
  })
})

describe('printScope', () => {
  it('says when everything is shown, and the print date', () => {
    expect(printScope(DEFAULT_VIEW_STATE, '2026-12-04')).toBe('Everything shown · Printed 4 December 2026')
  })

  it('lists what is hidden in the switch bar order, and the search', () => {
    const filters = {
      ...NO_FILTERS,
      hiddenStatuses: ['placeholder' as const],
      hiddenImpacts: ['low' as const],
      hideTraining: true,
      hiddenCategories: ['cruise' as const, 'tourism_peak' as const],
      query: ' arena ',
    }
    expect(hiddenLabels(filters)).toEqual(['Cruise', 'Tourism peak', 'Training', 'Low impact', 'Placeholder'])
    expect(printScope({ ...DEFAULT_VIEW_STATE, filters }, '2027-01-15')).toBe(
      'Hidden: Cruise, Tourism peak, Training, Low impact, Placeholder · Search: “arena” · Printed 15 January 2027',
    )
  })

  it('names the departments in the Training view, which ignores the switches', () => {
    const training: ViewState = { ...DEFAULT_VIEW_STATE, view: 'training', filters: { ...NO_FILTERS, hideTraining: true } }
    expect(printScope(training, '2026-12-04')).toBe('Every department · Printed 4 December 2026')
    expect(printScope({ ...training, department: 'Bar' }, '2026-12-04')).toBe(
      'Departments: Bar and All · Printed 4 December 2026',
    )
    expect(printScope({ ...training, department: 'All' }, '2026-12-04')).toBe('Department: All · Printed 4 December 2026')
  })

  it('leaves out a search that hides nothing, as the count line does (R5V)', () => {
    const filters = { ...NO_FILTERS, query: ' ^ ' }
    expect(printScope({ ...DEFAULT_VIEW_STATE, filters }, '2026-12-04')).toBe('Everything shown · Printed 4 December 2026')
  })
})
