export type ProductSection = 'all' | 'eligibility' | 'interest' | 'fees' | 'repayment' | 'collateral'

export function shows(section: ProductSection, target: Exclude<ProductSection, 'all'>): boolean {
  return section === 'all' || section === target
}
