import { z } from 'zod'

export const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const imageUrlSchema = z
  .string()
  .trim()
  .max(1000, 'Tối đa 1000 ký tự.')
  .refine((v) => v === '' || isHttpUrl(v), 'Đường dẫn phải bắt đầu bằng http:// hoặc https://.')
