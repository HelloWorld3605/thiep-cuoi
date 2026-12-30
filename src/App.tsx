import React, { useEffect, useState } from 'react'

import { preloadLandedRingImage, preloadRobinModel } from './components/ring/robin-cache'
import EnvelopeScreen from './screens/EnvelopeScreen'
import InvitationScreen from './screens/InvitationScreen'

export default function App() {
  const [opened, setOpened] = useState(() => {
    if (typeof window === 'undefined') return false
    return new URLSearchParams(window.location.search).has('nogate')
  })

  // Tải trước chim 3D & ảnh nhẫn ngay lúc hiển thị phong bì để mở thiệp xong chim xuất hiện tức thì
  useEffect(() => {
    void preloadRobinModel().catch(() => {})
    void preloadLandedRingImage().catch(() => {})
  }, [])

  if (opened) return <InvitationScreen />
  return <EnvelopeScreen onOpened={() => setOpened(true)} />
}
