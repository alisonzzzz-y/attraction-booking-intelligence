import { useEffect, useState } from 'react'

const SLOW_NOTICE_MS = 5_000

export function SlowServerNotice() {
  const [isSlow, setIsSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_NOTICE_MS)
    return () => clearTimeout(timer)
  }, [])

  return isSlow ? (
    <p>
      The server may be waking up after a quiet period. This can take up to two
      minutes, and we will keep trying.
    </p>
  ) : null
}
