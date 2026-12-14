import { asDecimal } from './decimals'
import type { MatrixFormValues } from './schemas'
import type { ApprovalMatrix, SaveApprovalMatrixBody } from './types'
import { editableVersion } from './workflow'

function blankToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

export function toMatrixRequest(values: MatrixFormValues): SaveApprovalMatrixBody {
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    description: blankToNull(values.description),
    productId: blankToNull(values.productId),
    customerSegment: blankToNull(values.customerSegment),
    branchId: blankToNull(values.branchId),
    riskRating: blankToNull(values.riskRating),
    collateralStatus: blankToNull(values.collateralStatus),
    securityClassification: blankToNull(values.securityClassification),
    exceptionType: blankToNull(values.exceptionType)?.toUpperCase() ?? null,
    automatedAllowed: values.automatedAllowed,
    amountMin: values.amountMin.trim(),
    amountMax: blankToNull(values.amountMax),
    levels: values.levels.map((level) => ({
      stage: level.stage,
      sequence: Number(level.sequence),
      roleCode: level.roleCode.trim().toUpperCase(),
      minAmount: blankToNull(level.minAmount),
      maxAmount: blankToNull(level.maxAmount),
      quorum: Number(level.quorum),
      expiryHours: Number(level.expiryHours),
      manualRequired: level.manualRequired,
      automated: level.automated,
      escalateOnExpiry: level.escalateOnExpiry,
    })),
  }
}

export function matrixToForm(matrix: ApprovalMatrix): MatrixFormValues {
  const version = editableVersion(matrix.versions)
  const levels = version?.levels ?? []
  return {
    code: matrix.code ?? '',
    name: matrix.name ?? '',
    description: matrix.description ?? '',
    productId: version?.productId ?? '',
    customerSegment: version?.customerSegment ?? '',
    branchId: version?.branchId ?? '',
    riskRating: version?.riskRating ?? '',
    collateralStatus: version?.collateralStatus ?? '',
    securityClassification: version?.securityClassification ?? '',
    exceptionType: version?.exceptionType ?? '',
    automatedAllowed: Boolean(version?.automatedAllowed),
    amountMin: asDecimal(version?.amountMin) ?? '',
    amountMax: asDecimal(version?.amountMax) ?? '',
    levels:
      levels.length === 0
        ? [
            {
              stage: 'LOAN_OFFICER',
              sequence: '1',
              roleCode: '',
              minAmount: '0',
              maxAmount: '',
              quorum: '1',
              expiryHours: '24',
              manualRequired: true,
              automated: false,
              escalateOnExpiry: false,
            },
          ]
        : levels.map((level) => ({
            stage: level.stage ?? '',
            sequence: level.sequence == null ? '' : String(level.sequence),
            roleCode: level.roleCode ?? '',
            minAmount: asDecimal(level.minAmount) ?? '',
            maxAmount: asDecimal(level.maxAmount) ?? '',
            quorum: level.quorum == null ? '' : String(level.quorum),
            expiryHours: level.expiryHours == null ? '' : String(level.expiryHours),
            manualRequired: Boolean(level.manualRequired),
            automated: Boolean(level.automated),
            escalateOnExpiry: Boolean(level.escalateOnExpiry),
          })),
  }
}

export function toInstant(value: string): string {
  return new Date(value).toISOString()
}
