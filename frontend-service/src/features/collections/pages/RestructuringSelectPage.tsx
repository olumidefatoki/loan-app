import { Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { collectionsHome, restructuringPath } from '../access'
import { CollectionTextField } from '../components/Fields'
import { loanLookupSchema, type LoanLookupValues } from '../schemas'

export function RestructuringSelectPage() {
  useDocumentTitle('Restructuring')
  const navigate = useNavigate()
  const form = useForm<LoanLookupValues>({ resolver: zodResolver(loanLookupSchema), defaultValues: { loanId: '' } })

  return (
    <>
      <PageHeader
        title="Restructuring"
        description="Choose the loan account to review. A request stays pending until a different officer with approval permission decides it. This screen does not change a posted repayment."
        breadcrumbs={[{ label: 'Collections', to: collectionsHome() }, { label: 'Restructuring' }]}
      />
      <Stack
        component="form"
        spacing={2}
        sx={{ maxWidth: 560 }}
        onSubmit={(event) => {
          void form.handleSubmit((values) => {
            void navigate(restructuringPath(values.loanId.trim()))
          })(event)
        }}
      >
        <CollectionTextField name="loanId" control={form.control} label="Loan account id" />
        <FormActions submitLabel="Open loan" />
      </Stack>
    </>
  )
}
