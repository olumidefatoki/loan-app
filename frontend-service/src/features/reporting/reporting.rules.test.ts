import { describe, expect, it } from 'vitest'
import { canEnterReporting, canViewFinancial, visibleReportScreens } from './access'
import { funnelPoints, groupCountPoints } from './charts'
import { customerCensusFigures, rateFigure, segmentLoanFigure } from './figures'
import { emptyFilters, filterIssue, toExportRequest, toReportParams } from './filters'

const ASSIGNED = '0f5b6c2a-7d4e-4f1a-9b3c-223344556677'
const OTHER = '11111111-1111-4111-8111-111111111111'

describe('reporting figures', () => {
  it('does not turn segment loan counts into customer counts', () => {
    expect(customerCensusFigures().map((figure) => figure.value)).toEqual(['Not supplied', 'Not supplied', 'Not supplied'])
    expect(segmentLoanFigure([{ code: 'INDIVIDUAL', loanCount: 8 }, { code: 'SME', loanCount: 0 }], 'INDIVIDUAL', 'Individual loans')).toEqual({
      label: 'Individual loans',
      value: '8',
    })
    expect(segmentLoanFigure([], 'SME', 'SME loans').value).toBe('Not supplied')
  })

  it('keeps an undefined collection rate blank', () => {
    expect(rateFigure('0.000000', false)).toBe('Not defined')
    expect(rateFigure('0.250000')).toBe('0.250000')
    expect(rateFigure(null, true)).toBe('Not supplied')
  })

  it('plots only counts and groups the service returned', () => {
    expect(funnelPoints({ total: 4, approved: 1 }).map((point) => point.label)).toEqual(['Total', 'Approved'])
    expect(groupCountPoints([{ name: 'Personal', code: 'PL', loanCount: 3 }])).toEqual([{ label: 'Personal (PL)', value: 3 }])
    expect(groupCountPoints([{ name: 'Personal', loanCount: null }])).toEqual([])
  })
})

describe('reporting filters', () => {
  it('sends a complete period and refuses another branch', () => {
    const filters = { ...emptyFilters(), startDate: '2026-01-01', endDate: '2026-01-31', branchId: ASSIGNED, customerSegment: 'SME' as const }
    expect(filterIssue(filters, [ASSIGNED])).toBeNull()
    expect(toReportParams(filters)).toMatchObject({
      startDate: '2026-01-01',
      endDate: '2026-01-31',
      branchId: ASSIGNED,
      customerSegment: 'SME',
      page: 0,
      size: 20,
    })
    expect(filterIssue({ ...filters, endDate: '' }, [ASSIGNED])).toMatch(/both/i)
    expect(filterIssue({ ...filters, branchId: OTHER }, [ASSIGNED])).toMatch(/outside/i)
  })

  it('keeps page size out of the export body', () => {
    const filters = { ...emptyFilters(), page: 2, loanOfficerId: ASSIGNED, riskCategory: 'low' }
    expect(toExportRequest('LOAN_PORTFOLIO', 'CSV', filters)).toEqual({
      report: 'LOAN_PORTFOLIO',
      format: 'CSV',
      startDate: undefined,
      endDate: undefined,
      branchId: undefined,
      productId: undefined,
      customerSegment: undefined,
      loanStatus: undefined,
      riskCategory: 'LOW',
      loanOfficerId: ASSIGNED,
      security: undefined,
      repaymentStatus: undefined,
    })
  })
})

describe('reporting access', () => {
  it('follows the reporting service permissions', () => {
    expect(canViewFinancial(['LOAN_APPLICATION_VIEW'])).toBe(false)
    expect(canViewFinancial(['REPORT_VIEW'])).toBe(true)
    expect(canEnterReporting(['COMPLIANCE_VIEW'])).toBe(false)
    expect(canEnterReporting(['COLLECTION_VIEW'])).toBe(true)
    expect(canEnterReporting(['REPORT_EXPORT'])).toBe(true)
    expect(visibleReportScreens(['LOAN_APPLICATION_VIEW']).map((screen) => screen.path)).toEqual([
      'origination',
      'disbursements',
      'repayments',
      'collections',
      'branches',
      'staff',
    ])
    expect(visibleReportScreens(['COMPLIANCE_VIEW'])).toEqual([])
    expect(visibleReportScreens(['REPORT_VIEW']).some((screen) => screen.path === 'executive')).toBe(true)
  })
})
