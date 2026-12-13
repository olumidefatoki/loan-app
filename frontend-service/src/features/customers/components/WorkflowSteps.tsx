import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import { Button, Stack, Step, StepLabel, Stepper } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import type { WorkflowLink } from '../workflow'

type WorkflowStepsProps = {
  steps: WorkflowLink[]
}

export function WorkflowSteps({ steps }: WorkflowStepsProps) {
  const active = steps.findIndex((step) => !step.complete)
  return (
    <Stack spacing={2}>
      <Stepper activeStep={active === -1 ? steps.length : active} alternativeLabel>
        {steps.map((step) => (
          <Step key={step.label} completed={step.complete}>
            <StepLabel>{step.label}</StepLabel>
          </Step>
        ))}
      </Stepper>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        {steps.map((step) => (
          <Button
            key={step.label}
            component={RouterLink}
            to={step.to}
            size="small"
            variant={step.complete ? 'text' : 'outlined'}
            startIcon={step.complete ? <CheckCircleOutlineIcon /> : undefined}
          >
            {step.label}
          </Button>
        ))}
      </Stack>
    </Stack>
  )
}
