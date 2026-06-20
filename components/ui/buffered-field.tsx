"use client"

import * as React from "react"

import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type BufferedInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  value?: string | null
  onValueChange: (value: string) => void
  debounceMs?: number
}

type BufferedTextareaProps = Omit<React.ComponentProps<typeof Textarea>, "value" | "onChange"> & {
  value?: string | null
  onValueChange: (value: string) => void
  debounceMs?: number
}

export const BufferedInput = React.forwardRef<HTMLInputElement, BufferedInputProps>(function BufferedInput({
  value,
  onValueChange,
  debounceMs = 140,
  onBlur,
  onFocus,
  ...props
}, ref) {
  const normalizedValue = value ?? ""
  const [localValue, setLocalValue] = React.useState(normalizedValue)
  const isFocusedRef = React.useRef(false)

  React.useEffect(() => {
    if (!isFocusedRef.current) {
      setLocalValue(normalizedValue)
    }
  }, [normalizedValue])

  React.useEffect(() => {
    if (!isFocusedRef.current || localValue === normalizedValue) return
    const timeoutId = window.setTimeout(() => onValueChange(localValue), debounceMs)
    return () => window.clearTimeout(timeoutId)
  }, [debounceMs, localValue, normalizedValue, onValueChange])

  return (
    <Input
      ref={ref}
      {...props}
      value={localValue}
      onFocus={(event) => {
        isFocusedRef.current = true
        onFocus?.(event)
      }}
      onChange={(event) => setLocalValue(event.target.value)}
      onBlur={(event) => {
        isFocusedRef.current = false
        if (localValue !== normalizedValue) {
          onValueChange(localValue)
        }
        onBlur?.(event)
      }}
    />
  )
})

export const BufferedTextarea = React.forwardRef<HTMLTextAreaElement, BufferedTextareaProps>(function BufferedTextarea({
  value,
  onValueChange,
  debounceMs = 180,
  onBlur,
  onFocus,
  ...props
}, ref) {
  const normalizedValue = value ?? ""
  const [localValue, setLocalValue] = React.useState(normalizedValue)
  const isFocusedRef = React.useRef(false)

  React.useEffect(() => {
    if (!isFocusedRef.current) {
      setLocalValue(normalizedValue)
    }
  }, [normalizedValue])

  React.useEffect(() => {
    if (!isFocusedRef.current || localValue === normalizedValue) return
    const timeoutId = window.setTimeout(() => onValueChange(localValue), debounceMs)
    return () => window.clearTimeout(timeoutId)
  }, [debounceMs, localValue, normalizedValue, onValueChange])

  return (
    <Textarea
      ref={ref}
      {...props}
      value={localValue}
      onFocus={(event) => {
        isFocusedRef.current = true
        onFocus?.(event)
      }}
      onChange={(event) => setLocalValue(event.target.value)}
      onBlur={(event) => {
        isFocusedRef.current = false
        if (localValue !== normalizedValue) {
          onValueChange(localValue)
        }
        onBlur?.(event)
      }}
    />
  )
})
