import React, { useRef } from 'react'

interface StyledUploadButtonProps {
  onFileSelect: (file: File) => void
  accept?: string
  maxSize?: number
  className?: string
  children?: React.ReactNode
}

export function StyledUploadButton({ 
  onFileSelect, 
  accept = "image/jpeg,image/jpg,image/png,image/webp,image/gif", 
  maxSize = 10 * 1024 * 1024, // 10MB default (will be optimized before upload)
  className = "",
  children = "آپلود تصویر"
}: StyledUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file size
      if (file.size > maxSize) {
        alert(`حجم فایل نباید بیشتر از ${Math.round(maxSize / (1024 * 1024))} مگابایت باشد`)
        return
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('فقط فایل‌های تصویری مجاز هستند')
        return
      }
      
      onFileSelect(file)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`cssbuttons-io-button ${className}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          fontFamily: 'inherit',
          fontWeight: '500',
          fontSize: '17px',
          padding: '0.8em 1.5em 0.8em 1.2em',
          color: 'white',
          background: 'linear-gradient(0deg, #8F8F8E 0%, #A0A0A0 100%)',
          border: 'none',
          boxShadow: '0 0.7em 1.5em -0.5em #8F8F8E',
          letterSpacing: '0.05em',
          borderRadius: '20em',
          cursor: 'pointer',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = '0 0.5em 1.5em -0.5em #7A7A7A'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = '0 0.7em 1.5em -0.5em #8F8F8E'
        }}
        onMouseDown={(e) => {
          e.currentTarget.style.boxShadow = '0 0.3em 1em -0.5em #6B6B6B'
        }}
        onMouseUp={(e) => {
          e.currentTarget.style.boxShadow = '0 0.5em 1.5em -0.5em #7A7A7A'
        }}
       >
         {children}
       </button>
      
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        style={{ display: 'none' }}
        // Note: HTML5 input doesn't support maxSize attribute directly
        // Validation is handled in handleFileChange
      />
    </>
  )
}
