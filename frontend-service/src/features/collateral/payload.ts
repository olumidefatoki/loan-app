import type {
  AllocateCollateralBody,
  CreateCollateralBody,
  CreateGuarantorBody,
  CreateValuationBody,
  GuaranteeAcceptanceBody,
  GuarantorVerificationBody,
  InsuranceBody,
  LinkGuarantorBody,
  ReleaseCollateralBody,
  UpdateCollateralBody,
  ValuationDecisionBody,
  VerifyCollateralBody,
} from './types'
import type {
  AllocateValues,
  GuaranteeDecisionValues,
  GuarantorDecisionValues,
  RegisterCollateralValues,
  LinkGuarantorValues,
  RegisterGuarantorValues,
  ReleaseValues,
  UpdateCollateralValues,
  ValuationDecisionValues,
  ValuationValues,
  VerifyCollateralValues,
} from './schemas'
import type { CheckOutcome } from './types'

function blankToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

function insuranceOf(values: {
  insurerName: string
  policyNumber: string
  coverAmount: string
  insuranceStartDate: string
  insuranceExpiryDate: string
}): InsuranceBody | null {
  if (
    [values.insurerName, values.policyNumber, values.coverAmount, values.insuranceStartDate, values.insuranceExpiryDate].every(
      (value) => value.trim().length === 0,
    )
  ) {
    return null
  }
  return {
    insurerName: values.insurerName.trim(),
    policyNumber: values.policyNumber.trim(),
    coverAmount: values.coverAmount.trim(),
    startDate: values.insuranceStartDate.trim(),
    expiryDate: values.insuranceExpiryDate.trim(),
  }
}

export function toCreateCollateral(values: RegisterCollateralValues): CreateCollateralBody {
  return {
    customerId: values.customerId.trim(),
    collateralType: values.collateralType,
    description: values.description.trim(),
    ownerName: values.ownerName.trim(),
    ownerIdentifier: blankToNull(values.ownerIdentifier),
    identificationNumber: blankToNull(values.identificationNumber),
    location: blankToNull(values.location),
    marketValue: values.marketValue.trim(),
    forcedSaleValue: values.forcedSaleValue.trim(),
    eligibleLendingValue: blankToNull(values.eligibleLendingValue),
    valuationDate: values.valuationDate.trim(),
    expiryDate: blankToNull(values.expiryDate),
    valuerName: values.valuerName.trim(),
    valuerReference: blankToNull(values.valuerReference),
    lendingRatio: blankToNull(values.lendingRatio),
    insurance: insuranceOf(values),
  }
}

export function toUpdateCollateral(values: UpdateCollateralValues): UpdateCollateralBody {
  return {
    description: blankToNull(values.description),
    ownerName: blankToNull(values.ownerName),
    ownerIdentifier: blankToNull(values.ownerIdentifier),
    identificationNumber: blankToNull(values.identificationNumber),
    location: blankToNull(values.location),
    insurance: insuranceOf(values),
  }
}

export function toValuation(values: ValuationValues): CreateValuationBody {
  return {
    kind: values.kind,
    marketValue: values.marketValue.trim(),
    forcedSaleValue: values.forcedSaleValue.trim(),
    eligibleLendingValue: blankToNull(values.eligibleLendingValue),
    valuationDate: values.valuationDate.trim(),
    expiryDate: blankToNull(values.expiryDate),
    valuerName: values.valuerName.trim(),
    valuerReference: blankToNull(values.valuerReference),
    lendingRatio: blankToNull(values.lendingRatio),
  }
}

export function toValuationDecision(values: ValuationDecisionValues): ValuationDecisionBody {
  return {
    decision: values.decision,
    reason: blankToNull(values.reason),
  }
}

export function toVerifyCollateral(values: VerifyCollateralValues): VerifyCollateralBody {
  const outcome = values.check === 'APPROVE' || values.check === 'REJECT' ? null : (values.outcome as CheckOutcome)
  return {
    check: values.check,
    outcome,
    notes: blankToNull(values.notes),
    encumbranceHolder: values.check === 'ENCUMBRANCE' ? blankToNull(values.encumbranceHolder) : null,
    encumbranceReference: values.check === 'ENCUMBRANCE' ? blankToNull(values.encumbranceReference) : null,
    encumbranceAmount: values.check === 'ENCUMBRANCE' && values.outcome === 'ENCUMBERED' ? blankToNull(values.encumbranceAmount) : null,
  }
}

export function toRelease(values: ReleaseValues): ReleaseCollateralBody {
  return {
    settlementReference: values.settlementReference.trim(),
    dischargeReference: values.dischargeReference.trim(),
    reason: values.reason.trim(),
  }
}

export function toAllocate(collateralId: string, values: AllocateValues): AllocateCollateralBody {
  return {
    collateralId,
    allocatedAmount: values.allocatedAmount.trim(),
    sharedSecurity: values.sharedSecurity,
  }
}

export function toCreateGuarantor(values: RegisterGuarantorValues): CreateGuarantorBody {
  return {
    fullName: values.fullName.trim(),
    phoneNumber: values.phoneNumber.trim(),
    email: blankToNull(values.email),
    addressLine: values.addressLine.trim(),
    bvn: values.bvn.trim(),
    nin: values.nin.trim(),
    bvnVerificationReference: values.bvnVerificationReference.trim(),
    ninVerificationReference: values.ninVerificationReference.trim(),
    employmentStatus: values.employmentStatus,
    employerName: blankToNull(values.employerName),
    jobTitle: blankToNull(values.jobTitle),
    monthlyIncome: values.monthlyIncome.trim(),
    monthlyObligations: values.monthlyObligations.trim(),
    consentGiven: true,
    consentStatement: values.consentStatement.trim(),
  }
}

export function toGuarantorDecision(values: GuarantorDecisionValues): GuarantorVerificationBody {
  return {
    decision: values.decision,
    notes: blankToNull(values.notes),
  }
}

export function toGuaranteeDecision(values: GuaranteeDecisionValues): GuaranteeAcceptanceBody {
  return {
    decision: values.decision,
    notes: blankToNull(values.notes),
  }
}

export function toLinkGuarantor(guarantorId: string, values: LinkGuarantorValues): LinkGuarantorBody {
  return {
    guarantorId,
    relationship: values.relationship.trim(),
  }
}
