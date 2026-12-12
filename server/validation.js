export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function requiredText(value, label, min, max) {
  if (
    typeof value !== 'string' ||
    value.trim().length < min ||
    value.trim().length > max
  ) {
    throw new HttpError(400, `${label} must contain ${min}–${max} characters.`)
  }
  return value.trim()
}

export function optionalText(value, label, max) {
  if (value === undefined || value === '') return ''
  return requiredText(value, label, 0, max)
}

export function validateEmail(value) {
  const email = requiredText(value, 'Email address', 5, 254).toLowerCase()
  if (
    !/^[A-Z0-9.!#$%&'*+\/=?^_\x60{|}~-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+$/i.test(
      email,
    )
  )
    throw new HttpError(400, 'Enter a valid email address.')
  return email
}

export function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw new HttpError(400, 'Password must contain 8–128 characters.')
  }
  return value
}

export function tunisDate(value) {
  const date =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
      ? new Date(`${value}+01:00`)
      : new Date(NaN)
  if (
    !Number.isFinite(date.valueOf()) ||
    new Date(date.valueOf() + 3600000).toISOString().slice(0, 16) !== value
  ) {
    throw new HttpError(400, 'Enter a valid date and time.')
  }
  return date.toISOString()
}
