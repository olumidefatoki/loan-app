import MockAdapter from 'axios-mock-adapter'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { api } from '../../services/apiClient'
import { preserveDecimalJson } from './decimals'
import { toCreateRequest, toTerms } from './payload'
import { emptyProductForm, productFormSchema, type ProductFormValues } from './schemas'
import { getLoanProduct, listProductsForNewApplications } from './services/productApi'
import type { LoanProduct, LoanProductVersion } from './types'
import { isSelectableForNewApplication, productActions, resolveEditTarget } from './workflow'

const PRODUCT_ID = '11111111-1111-4111-8111-111111111111'
const ACTIVE_VERSION_ID = '22222222-2222-4222-8222-222222222222'
const DRAFT_VERSION_ID = '33333333-3333-4333-8333-333333333333'
const MAKER_ID = '44444444-4444-4444-8444-444444444444'
const CHECKER_ID = '55555555-5555-4555-8555-555555555555'

function validForm(overrides: Partial<ProductFormValues> = {}): ProductFormValues {
  return {
    ...emptyProductForm(),
    productCode: 'SALARY_ADVANCE',
    category: 'PERSONAL',
    productName: 'Salary advance',
    description: 'Short-term advance',
    customerSegment: 'INDIVIDUAL',
    minimumAmount: '1000.00',
    maximumAmount: '50000.50',
    minimumTenure: '1',
    maximumTenure: '12',
    interestRate: '15.2500',
    ...overrides,
  }
}

function version(overrides: Partial<LoanProductVersion> = {}): LoanProductVersion {
  return {
    id: ACTIVE_VERSION_ID,
    versionNumber: 1,
    status: 'ACTIVE',
    productName: 'Salary advance',
    customerSegment: 'INDIVIDUAL',
    currencyCode: 'NGN',
    minimumAmount: '1000.00',
    maximumAmount: '50000.50',
    minimumTenure: 1,
    maximumTenure: 12,
    tenureUnit: 'MONTHS',
    interestRate: '15.2500',
    interestMethod: 'REDUCING_BALANCE',
    interestPeriod: 'ANNUAL',
    repaymentFrequency: 'MONTHLY',
    dayCountConvention: 'ACTUAL_365',
    roundingPrecision: 2,
    roundingMethod: 'HALF_UP',
    gracePeriodDays: 0,
    earlyRepaymentRule: 'ALLOWED',
    guarantorRequired: false,
    minimumGuarantors: 0,
    creditBureauRequired: false,
    penaltyBasis: 'NONE',
    penaltyGraceDays: 0,
    submittedBy: MAKER_ID,
    fees: [],
    documents: [],
    eligibilityRules: [],
    collateralRules: [],
    approvalRules: [],
    ...overrides,
  }
}

function product(overrides: Partial<LoanProduct> = {}): LoanProduct {
  const current = overrides.currentVersion ?? version()
  return {
    id: PRODUCT_ID,
    productCode: 'SALARY_ADVANCE',
    category: 'PERSONAL',
    status: 'ACTIVE',
    currentVersion: current,
    ...overrides,
  }
}

describe('loan product decimals', () => {
  it('keeps a large monetary value as a string', () => {
    const parsed = preserveDecimalJson(
      '{"minimumAmount":9007199254740993.25,"interestRate":15.2500,"fees":[{"amount":10.50,"rate":null}]}',
    ) as { minimumAmount: string; interestRate: string; fees: Array<{ amount: string; rate: null }> }
    expect(parsed.minimumAmount).toBe('9007199254740993.25')
    expect(parsed.interestRate).toBe('15.2500')
    expect(parsed.fees[0]?.amount).toBe('10.50')
    expect(parsed.fees[0]?.rate).toBeNull()
  })
})

describe('loan product validation', () => {
  it('accepts a personal product that matches the service rules', () => {
    expect(productFormSchema('create').safeParse(validForm()).success).toBe(true)
  })

  it('rejects a maximum below the minimum and an unsecured product with collateral', () => {
    const amount = productFormSchema('create').safeParse(validForm({ maximumAmount: '10.00' }))
    expect(amount.success).toBe(false)
    const unsecured = productFormSchema('create').safeParse(
      validForm({
        category: 'UNSECURED',
        collateralRules: [{ collateralType: 'LAND', description: '', mandatory: true, minimumCoveragePercent: '80.00' }],
      }),
    )
    expect(unsecured.success).toBe(false)
  })

  it('requires mandatory collateral on a secured product and keeps fee fields apart', () => {
    const secured = productFormSchema('create').safeParse(validForm({ category: 'SECURED' }))
    expect(secured.success).toBe(false)
    const flatFee = productFormSchema('create').safeParse(
      validForm({
        fees: [{ feeType: 'PROCESSING', name: 'Processing fee', calculation: 'FLAT_AMOUNT', amount: '250.00', rate: '1.5' }],
      }),
    )
    expect(flatFee.success).toBe(false)
  })

  it('sends money and rates as decimal strings', () => {
    const request = toCreateRequest(
      validForm({
        fees: [{ feeType: 'MANAGEMENT', name: 'Insurance', calculation: 'PERCENTAGE', amount: '', rate: '1.2500' }],
        penaltyBasis: 'FLAT_AMOUNT',
        penaltyAmount: '500.00',
      }),
    )
    expect(request.productCode).toBe('SALARY_ADVANCE')
    expect(request.terms.minimumAmount).toBe('1000.00')
    expect(request.terms.maximumAmount).toBe('50000.50')
    expect(request.terms.interestRate).toBe('15.2500')
    expect(request.terms.fees[0]).toEqual({
      feeType: 'MANAGEMENT',
      name: 'Insurance',
      calculation: 'PERCENTAGE',
      amount: null,
      rate: '1.2500',
    })
    expect(request.terms.penaltyAmount).toBe('500.00')
    expect(typeof request.terms.minimumAmount).toBe('string')
  })

  it('does not copy a historical version into an in-place update', () => {
    const active = version()
    const draft = version({ id: DRAFT_VERSION_ID, versionNumber: 2, status: 'DRAFT', interestRate: '12.0000' })
    const target = resolveEditTarget(
      product({ currentVersion: active, pendingVersionId: DRAFT_VERSION_ID, pendingVersionStatus: 'DRAFT' }),
      [active, draft],
      MAKER_ID,
    )
    expect(target.mode).toBe('update')
    if (target.mode === 'update') {
      expect(target.version.id).toBe(DRAFT_VERSION_ID)
      expect(toTerms(validForm({ interestRate: '12.0000' })).interestRate).toBe('12.0000')
    }
  })
})

describe('loan product workflow', () => {
  it('opens a new version from the live terms instead of editing them', () => {
    const target = resolveEditTarget(product(), [version()], MAKER_ID)
    expect(target.mode).toBe('open')
    if (target.mode === 'open') {
      expect(target.version.id).toBe(ACTIVE_VERSION_ID)
    }
  })

  it('offers approval only to a different officer with approval permission', () => {
    const pending = version({ status: 'PENDING_APPROVAL', submittedBy: MAKER_ID })
    const pendingProduct = product({ status: 'PENDING_APPROVAL', currentVersion: pending })
    const maker = productActions({
      product: pendingProduct,
      versions: [pending],
      canManage: true,
      canApprove: true,
      actorId: MAKER_ID,
    })
    const checker = productActions({
      product: pendingProduct,
      versions: [pending],
      canManage: false,
      canApprove: true,
      actorId: CHECKER_ID,
    })
    const viewer = productActions({
      product: pendingProduct,
      versions: [pending],
      canManage: false,
      canApprove: false,
      actorId: CHECKER_ID,
    })
    expect(maker.approve).toBe(false)
    expect(maker.returnToDraft).toBe(true)
    expect(checker.approve).toBe(true)
    expect(viewer.approve).toBe(false)
    expect(viewer.activate).toBe(false)
  })

  it('keeps inactive products out of a new application', () => {
    expect(isSelectableForNewApplication({ status: 'ACTIVE' })).toBe(true)
    for (const status of ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SUSPENDED', 'DEACTIVATED', 'SUPERSEDED']) {
      expect(isSelectableForNewApplication({ status })).toBe(false)
    }
  })
})

describe('loan product API', () => {
  let mock: MockAdapter

  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('reads monetary fields as strings from the product service', async () => {
    mock.onGet(`/api/v1/loan-products/${PRODUCT_ID}`).reply(
      200,
      `{"success":true,"code":"OK","message":"Success","data":{"id":"${PRODUCT_ID}","productCode":"SALARY_ADVANCE","status":"ACTIVE","currentVersion":{"minimumAmount":9007199254740993.25,"interestRate":15.2500}},"correlationId":"cid","timestamp":"2026-12-13T00:00:00Z"}`,
    )
    const loaded = await getLoanProduct(PRODUCT_ID)
    expect(loaded.currentVersion?.minimumAmount).toBe('9007199254740993.25')
    expect(loaded.currentVersion?.interestRate).toBe('15.2500')
  })

  it('asks for active products and drops any other status', async () => {
    mock.onGet('/api/v1/loan-products').reply((config) => {
      expect(config.params).toMatchObject({ status: 'ACTIVE' })
      return [
        200,
        {
          success: true,
          code: 'OK',
          message: 'Success',
          data: {
            items: [
              { id: PRODUCT_ID, status: 'ACTIVE', productCode: 'SALARY_ADVANCE', minimumAmount: '1000.00' },
              { id: DRAFT_VERSION_ID, status: 'SUSPENDED', productCode: 'OLD', minimumAmount: '10.00' },
            ],
            page: 0,
            size: 20,
            total: 2,
          },
          correlationId: 'cid',
          timestamp: '2026-12-13T00:00:00Z',
        },
      ]
    })
    const page = await listProductsForNewApplications()
    expect(page.items.map((item) => item.status)).toEqual(['ACTIVE'])
    expect(page.total).toBe(1)
  })
})
