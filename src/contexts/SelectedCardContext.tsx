'use client'

import React, { createContext, useContext, useState, ReactNode } from 'react'

interface SelectedCardContextType {
  selectedCardId: string | null
  setSelectedCardId: (cardId: string | null) => void
}

const SelectedCardContext = createContext<SelectedCardContextType | undefined>(undefined)

export function SelectedCardProvider({ children }: { children: ReactNode }) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)

  return (
    <SelectedCardContext.Provider value={{ selectedCardId, setSelectedCardId }}>
      {children}
    </SelectedCardContext.Provider>
  )
}

export function useSelectedCard() {
  const context = useContext(SelectedCardContext)
  if (context === undefined) {
    throw new Error('useSelectedCard must be used within a SelectedCardProvider')
  }
  return context
}




