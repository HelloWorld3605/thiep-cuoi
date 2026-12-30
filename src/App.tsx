import React, { useState } from 'react'

import EnvelopeScreen from './screens/EnvelopeScreen'
import InvitationScreen from './screens/InvitationScreen'

export default function App() {
  const [opened, setOpened] = useState(() => {
    if (typeof window === 'undefined') return false
    return new URLSearchParams(window.location.search).has('nogate')
  })

  if (opened) return <InvitationScreen />
  return <EnvelopeScreen onOpened={() => setOpened(true)} />
}
