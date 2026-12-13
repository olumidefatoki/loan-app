import SearchIcon from '@mui/icons-material/Search'
import { InputAdornment, TextField } from '@mui/material'

type SearchInputProps = {
  value: string
  onChange: (value: string) => void
  onSearch?: () => void
  label?: string
  placeholder?: string
}

export function SearchInput({
  value,
  onChange,
  onSearch,
  label = 'Search',
  placeholder = 'Search',
}: SearchInputProps) {
  return (
    <TextField
      value={value}
      onChange={(event) => onChange(event.target.value)}
      label={label}
      placeholder={placeholder}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          onSearch?.()
        }
      }}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" aria-hidden />
            </InputAdornment>
          ),
        },
      }}
    />
  )
}
