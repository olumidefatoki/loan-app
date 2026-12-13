import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { ProductEditor } from '../components/ProductEditor'

export function ProductEditPage() {
  useDocumentTitle('Edit loan product')
  return (
    <ProductEditor
      section="all"
      title="Edit loan product"
      description="Update the open draft, or open the next version when the current terms are already in force. Existing loans keep the version they were booked on."
    />
  )
}

export function ProductEligibilityPage() {
  useDocumentTitle('Product eligibility')
  return (
    <ProductEditor
      section="eligibility"
      title="Eligibility"
      description="Customer segment, eligibility rules, bureau requirements, and the documents a customer must supply."
    />
  )
}

export function ProductInterestPage() {
  useDocumentTitle('Product interest')
  return (
    <ProductEditor
      section="interest"
      title="Interest"
      description="Flat or reducing-balance interest, the rate, and how the product service rounds the result."
    />
  )
}

export function ProductFeesPage() {
  useDocumentTitle('Product fees')
  return (
    <ProductEditor
      section="fees"
      title="Fees"
      description="Processing, management, and insurance fees, plus the late payment penalty."
    />
  )
}

export function ProductRepaymentPage() {
  useDocumentTitle('Product repayment')
  return (
    <ProductEditor
      section="repayment"
      title="Repayment"
      description="Loan amount limits, tenor, repayment frequency, grace period, and early repayment."
    />
  )
}

export function ProductCollateralPage() {
  useDocumentTitle('Product collateral')
  return (
    <ProductEditor
      section="collateral"
      title="Collateral"
      description="Collateral requirements and guarantors for this product version."
    />
  )
}
