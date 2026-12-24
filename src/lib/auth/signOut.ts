// Lets the API layer, which is outside React, end the session held by AuthProvider.
let listener: (() => void) | null = null

export function onSignedOut(handler: () => void): () => void {
  listener = handler
  return () => {
    if (listener === handler) listener = null
  }
}

export function signOutLocally() {
  listener?.()
}
