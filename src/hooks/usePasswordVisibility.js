import { useCallback, useState } from 'react'

export function usePasswordVisibility(initialVisible = false) {
  const [isVisible, setIsVisible] = useState(initialVisible)

  const toggleVisibility = useCallback(() => {
    setIsVisible((visible) => !visible)
  }, [])

  return { isVisible, toggleVisibility }
}
