const CLIENT_ID_KEY = 'retro-client-id'

export function getClientId(): string {
  if (typeof window === 'undefined') {
    return `server-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  }
  try {
    let clientId = localStorage.getItem(CLIENT_ID_KEY)
    if (!clientId) {
      clientId = `client-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
      localStorage.setItem(CLIENT_ID_KEY, clientId)
    }
    return clientId
  } catch {
    // Fallback when localStorage is unavailable
    return `client-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  }
}

export function getRequestId(): string {
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}


