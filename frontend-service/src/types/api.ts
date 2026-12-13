export type FieldViolation = {
  field: string
  message: string
}

export type ApiSuccess<T> = {
  success: boolean
  code: string
  message: string
  data: T
  correlationId: string
  timestamp: string
}

export type ApiErrorBody = {
  success: boolean
  code: string
  message: string
  errors: FieldViolation[]
  correlationId: string
  timestamp: string
  path: string
}

export type PageResponse<T> = {
  items: T[]
  page: number
  size: number
  total: number
}
