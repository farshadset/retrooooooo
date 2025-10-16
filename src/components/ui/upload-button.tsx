'use client'

import React, { useRef } from 'react'

interface UploadButtonProps {
  accept?: string
  onChange: (file: File | null) => void
  className?: string
  disabled?: boolean
  children?: React.ReactNode
}

export function UploadButton({ 
  accept = "image/*", 
  onChange, 
  className = "",
  disabled = false,
  children = "آپلود فایل"
}: UploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null
    onChange(file)
  }

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />
      <button
        onClick={handleClick}
        disabled={disabled}
        className="cssbuttons-io-button"
        style={{
          display: 'flex',
          alignItems: 'center',
          fontFamily: 'inherit',
          fontWeight: '500',
          fontSize: '17px',
          padding: '0.8em 1.5em 0.8em 1.2em',
          color: 'white',
          background: 'linear-gradient(0deg, #757574 0%, #9a9a99 100%)',
          border: 'none',
          boxShadow: '0 0.7em 1.5em -0.5em rgba(117, 117, 116, 0.3)',
          letterSpacing: '0.05em',
          borderRadius: '20em',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          transition: 'all 0.2s ease',
          direction: 'rtl'
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = '0 0.5em 1.5em -0.5em rgba(117, 117, 116, 0.4)'
          }
        }}
        onMouseLeave={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = '0 0.7em 1.5em -0.5em rgba(117, 117, 116, 0.3)'
          }
        }}
        onMouseDown={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = '0 0.3em 1em -0.5em rgba(117, 117, 116, 0.5)'
          }
        }}
        onMouseUp={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = '0 0.5em 1.5em -0.5em rgba(117, 117, 116, 0.4)'
          }
        }}
      >
        <svg 
          viewBox="0 0 640 512" 
          fill="white" 
          height="1em" 
          xmlns="http://www.w3.org/2000/svg"
          style={{ marginLeft: '8px' }}
        >
          <path d="M144 480C64.5 480 0 415.5 0 336c0-62.8 40.2-116.2 96.2-135.9c-.1-2.7-.2-5.4-.2-8.1c0-88.4 71.6-160 160-160c59.3 0 111 32.2 138.7 80.2C409.9 102 428.3 96 448 96c53 0 96 43 96 96c0 12.2-2.3 23.8-6.4 34.6C596 238.4 640 290.1 640 352c0 70.7-57.3 128-128 128H144zm79-217c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l39-39V392c0 13.3 10.7 24 24 24s24-10.7 24-24V257.9l39 39c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-80-80c-9.4-9.4-24.6-9.4-33.9 0l-80 80z" />
        </svg>
        <span>{children}</span>
      </button>
    </div>
  )
}
