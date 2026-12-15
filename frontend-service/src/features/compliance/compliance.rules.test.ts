import { describe, expect, it } from 'vitest'
import { hasInvestigationNote, manageBlock, resolutionBlock } from './rules'

const note = { activityType: 'NOTE' }

describe('compliance case rules', () => {
  it('keeps a sanctions decision closed until a note exists', () => {
    expect(
      resolutionBlock({
        status: 'OPEN',
        caseType: 'SANCTIONS',
        openedBy: 'officer-a',
        actorId: 'officer-b',
        activities: [],
        canDecide: true,
      }),
    ).toMatch(/investigation note/i)
    expect(hasInvestigationNote([note])).toBe(true)
  })

  it('asks a different officer to decide and leaves a cleared case unchanged', () => {
    expect(
      resolutionBlock({
        status: 'IN_REVIEW',
        caseType: 'AML',
        openedBy: 'officer-a',
        actorId: 'officer-a',
        activities: [note],
        canDecide: true,
      }),
    ).toMatch(/different officer/i)
    expect(
      resolutionBlock({
        status: 'CLEARED',
        caseType: 'PEP',
        openedBy: 'officer-a',
        actorId: 'officer-b',
        activities: [note],
        canDecide: true,
      }),
    ).toMatch(/already decided/i)
  })

  it('allows a decision when the note is present and the officer may decide', () => {
    expect(
      resolutionBlock({
        status: 'ASSIGNED',
        caseType: 'PEP',
        openedBy: null,
        actorId: 'officer-b',
        activities: [note],
        canDecide: true,
      }),
    ).toBeNull()
    expect(manageBlock(true, false)).toMatch(/compliance management/i)
    expect(manageBlock(false, true)).toMatch(/already decided/i)
  })
})
