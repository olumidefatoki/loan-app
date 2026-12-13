import type { Control, FieldValues, Path } from 'react-hook-form'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { NIGERIAN_STATES } from '../labels'
import { RhfSelect } from './RhfSelect'

type AddressFieldsProps<T extends FieldValues> = {
  control: Control<T>
  line1: Path<T>
  line2: Path<T>
  lga: Path<T>
  state: Path<T>
  postalCode: Path<T>
}

export function AddressFields<T extends FieldValues>({
  control,
  line1,
  line2,
  lga,
  state,
  postalCode,
}: AddressFieldsProps<T>) {
  return (
    <>
      <RhfTextField name={line1} control={control} label="Address line 1" autoComplete="address-line1" />
      <RhfTextField name={line2} control={control} label="Address line 2" autoComplete="address-line2" />
      <RhfTextField name={lga} control={control} label="LGA" autoComplete="address-level2" />
      <RhfSelect
        name={state}
        control={control}
        label="State"
        options={NIGERIAN_STATES.map((item) => ({ value: item, label: item }))}
      />
      <RhfTextField name={postalCode} control={control} label="Postal code" autoComplete="postal-code" />
    </>
  )
}
