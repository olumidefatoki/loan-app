import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { RhfDateField } from './RhfDateField'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { useInvalidateCustomer } from '../hooks/useCustomerBundle'
import { formatDate, labelOf, maskedContact } from '../labels'
import { directorPayload, ownerPayload } from '../payload'
import {
  beneficialOwnerSchema,
  directorSchema,
  type BeneficialOwnerFormValues,
  type DirectorFormValues,
} from '../schemas'
import { addBeneficialOwner, addDirector } from '../services/customerApi'
import type { Party } from '../types'

type PartyManagerProps = {
  customerId: string
  directors: Party[]
  owners: Party[]
  canWrite: boolean
}

const directorDefaults: DirectorFormValues = {
  fullName: '',
  dateOfBirth: '',
  phoneNumber: '',
  email: '',
  position: '',
  bvn: '',
  nin: '',
}

const ownerDefaults: BeneficialOwnerFormValues = {
  fullName: '',
  dateOfBirth: '',
  phoneNumber: '',
  email: '',
  ownershipPercentage: '',
  bvn: '',
  nin: '',
}

function PartyTable({ title, people, ownership }: { title: string; people: Party[]; ownership?: boolean }) {
  if (people.length === 0) {
    return <EmptyState title={`No ${title.toLowerCase()}`} description="People added here are stored on the customer record. Identity numbers are returned masked." />
  }
  return (
    <Table size="small" aria-label={title}>
      <TableHead>
        <TableRow>
          <TableCell>Name</TableCell>
          <TableCell>Contact</TableCell>
          <TableCell>{ownership ? 'Ownership' : 'Position'}</TableCell>
          <TableCell>BVN</TableCell>
          <TableCell>NIN</TableCell>
          <TableCell>Date of birth</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {people.map((person) => (
          <TableRow key={person.id}>
            <TableCell>{person.fullName}</TableCell>
            <TableCell>{maskedContact(person.email, person.phoneNumber)}</TableCell>
            <TableCell>{ownership ? `${person.ownershipPercentage ?? '—'}%` : person.position || '—'}</TableCell>
            <TableCell>{person.bvnMasked || '—'}</TableCell>
            <TableCell>{person.ninMasked || '—'}</TableCell>
            <TableCell>{formatDate(person.dateOfBirth)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function PartyManager({ customerId, directors, owners, canWrite }: PartyManagerProps) {
  const invalidate = useInvalidateCustomer()
  const [directorError, setDirectorError] = useState<string | null>(null)
  const [ownerError, setOwnerError] = useState<string | null>(null)
  const directorForm = useForm<DirectorFormValues>({ resolver: zodResolver(directorSchema), defaultValues: directorDefaults })
  const ownerForm = useForm<BeneficialOwnerFormValues>({ resolver: zodResolver(beneficialOwnerSchema), defaultValues: ownerDefaults })

  const directorMutation = useMutation({
    mutationFn: (values: DirectorFormValues) => addDirector(customerId, directorPayload(values)),
    onSuccess: () => {
      directorForm.reset(directorDefaults)
      setDirectorError(null)
      invalidate(customerId)
    },
  })
  const ownerMutation = useMutation({
    mutationFn: (values: BeneficialOwnerFormValues) => addBeneficialOwner(customerId, ownerPayload(values)),
    onSuccess: () => {
      ownerForm.reset(ownerDefaults)
      setOwnerError(null)
      invalidate(customerId)
    },
  })

  return (
    <Stack spacing={3}>
      <FormSection title="Directors">
        <PartyTable title="Directors" people={directors} />
        {canWrite ? (
          <Stack
            component="form"
            spacing={2}
            onSubmit={directorForm.handleSubmit(async (values) => {
              setDirectorError(null)
              try {
                await directorMutation.mutateAsync(values)
              } catch (error) {
                applyApiFieldErrors(error, directorForm.setError)
                setDirectorError(formErrorMessage(error, 'The director could not be added'))
              }
            })}
            noValidate
          >
            {directorError ? <Alert severity="error">{directorError}</Alert> : null}
            <RhfTextField name="fullName" control={directorForm.control} label="Full name" autoComplete="name" />
            <RhfDateField name="dateOfBirth" control={directorForm.control} label="Date of birth" />
            <RhfTextField name="phoneNumber" control={directorForm.control} label="Phone number" autoComplete="tel" />
            <RhfTextField name="email" control={directorForm.control} label="Email" autoComplete="email" />
            <RhfTextField name="position" control={directorForm.control} label="Position" />
            <RhfTextField name="bvn" control={directorForm.control} label="BVN" inputMode="numeric" autoComplete="off" />
            <RhfTextField name="nin" control={directorForm.control} label="NIN" inputMode="numeric" autoComplete="off" />
            <FormActions submitLabel="Add director" loading={directorMutation.isPending} />
          </Stack>
        ) : (
          <Alert severity="info">Adding a director requires permission to create customers.</Alert>
        )}
      </FormSection>
      <FormSection title="Beneficial owners" description="Ownership is retained on the customer record. The bank returns BVN and NIN masked.">
        <PartyTable title="Beneficial owners" people={owners} ownership />
        {canWrite ? (
          <Stack
            component="form"
            spacing={2}
            onSubmit={ownerForm.handleSubmit(async (values) => {
              setOwnerError(null)
              try {
                await ownerMutation.mutateAsync(values)
              } catch (error) {
                applyApiFieldErrors(error, ownerForm.setError)
                setOwnerError(formErrorMessage(error, 'The beneficial owner could not be added'))
              }
            })}
            noValidate
          >
            {ownerError ? <Alert severity="error">{ownerError}</Alert> : null}
            <RhfTextField name="fullName" control={ownerForm.control} label="Full name" autoComplete="name" />
            <RhfDateField name="dateOfBirth" control={ownerForm.control} label="Date of birth" />
            <RhfTextField name="phoneNumber" control={ownerForm.control} label="Phone number" autoComplete="tel" />
            <RhfTextField name="email" control={ownerForm.control} label="Email" autoComplete="email" />
            <RhfTextField name="ownershipPercentage" control={ownerForm.control} label="Ownership percentage" inputMode="numeric" />
            <RhfTextField name="bvn" control={ownerForm.control} label="BVN" inputMode="numeric" autoComplete="off" />
            <RhfTextField name="nin" control={ownerForm.control} label="NIN" inputMode="numeric" autoComplete="off" />
            <Button type="submit" variant="contained" disabled={ownerMutation.isPending}>
              {ownerMutation.isPending ? 'Please wait…' : 'Add beneficial owner'}
            </Button>
          </Stack>
        ) : null}
      </FormSection>
      <Alert severity="info">Review cases opened by screening use the names stored here. {labelOf('PEP')} and sanctions results stay on the KYC record.</Alert>
    </Stack>
  )
}
