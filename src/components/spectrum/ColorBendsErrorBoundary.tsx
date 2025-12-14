'use client'

import React, { Component, ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export class ColorBendsErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ColorBends Error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      // Return fallback gradient background
      return this.props.fallback || (
        <div 
          style={{
            width: '100%',
            height: '100%',
            background: 'linear-gradient(135deg, #ff6b9d, #c084fc, #60a5fa)',
            backgroundSize: '200% 200%',
            animation: 'gradient 15s ease infinite'
          }}
        />
      )
    }

    return this.props.children
  }
}




