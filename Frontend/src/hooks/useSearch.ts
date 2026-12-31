import { useCallback, useState } from 'react'
import { useDebounce } from './useDebounce'

export function useSearch(initial = '') {
  const [text, setText] = useState(initial)
  const debounced = useDebounce(text, 300)
  const clear = useCallback(() => setText(''), [])

  return {
    text,
    setText,
    debounced,
    clear,
    hasText: text.trim() !== '',
  }
}
