import React, { useCallback } from 'react'
import { cn } from '@/lib/utils'

interface IOSSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  id?: string
  className?: string
}

export const IOSSwitch = React.memo<IOSSwitchProps>(({ 
  checked, 
  onChange, 
  disabled = false, 
  id,
  className 
}) => {
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled) {
      onChange(e.target.checked)
    }
  }, [disabled, onChange])

  return (
    <div className={cn("ios-switch-container", className)}>
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={handleChange}
        disabled={disabled}
        className="ios-switch-checkbox"
      />
      <label htmlFor={id} className="ios-switch-label">
        <span className="ios-switch-slider" />
      </label>
    </div>
  )
})

IOSSwitch.displayName = 'IOSSwitch'
