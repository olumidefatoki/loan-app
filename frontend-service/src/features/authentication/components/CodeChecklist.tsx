import { Checkbox, FormControlLabel, FormGroup, FormHelperText, Typography } from '@mui/material'

type CodeChecklistProps = {
  legend: string
  options: { code: string; label: string }[]
  selected: string[]
  disabled?: boolean
  error?: string
  onChange: (codes: string[]) => void
}

export function CodeChecklist({ legend, options, selected, disabled = false, error, onChange }: CodeChecklistProps) {
  return (
    <FormGroup>
      <Typography component="p" sx={{ fontWeight: 600, mb: 1 }}>
        {legend}
      </Typography>
      {options.map((option) => {
        const checked = selected.includes(option.code)
        return (
          <FormControlLabel
            key={option.code}
            disabled={disabled}
            control={
              <Checkbox
                checked={checked}
                onChange={(event) => {
                  if (event.target.checked) {
                    onChange([...selected, option.code])
                    return
                  }
                  onChange(selected.filter((code) => code !== option.code))
                }}
              />
            }
            label={option.label}
          />
        )
      })}
      {error ? <FormHelperText error>{error}</FormHelperText> : null}
    </FormGroup>
  )
}
