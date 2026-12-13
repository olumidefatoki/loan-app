import { Card, CardContent, Stack, Typography } from '@mui/material'
import { calculationText, labelFromKey, moneyText, textOr } from '../display'
import type { CalculationLine } from '../types'
import { MetricList } from './MetricList'

type CalculationDetailProps = {
  title: string
  line: CalculationLine | null | undefined
  kind: 'money' | 'ratio'
}

export function CalculationDetail({ title, line, kind }: CalculationDetailProps) {
  const inputs = Object.entries(line?.inputs ?? {})
  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h3" component="h2">
            {title}
          </Typography>
          <MetricList
            group={title}
            figures={[
              { label: 'Formula', value: textOr(line?.formula, 'Not returned') },
              { label: 'Expression', value: textOr(line?.expression, 'Not returned') },
              { label: 'Result', value: calculationText(line, kind) },
            ]}
          />
          {inputs.length > 0 ? (
            <MetricList
              group={`${title} inputs`}
              figures={inputs.map(([key, value]) => ({ label: labelFromKey(key), value: moneyText(value) }))}
            />
          ) : (
            <Typography color="text.secondary">The credit service did not return the inputs for this calculation.</Typography>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
