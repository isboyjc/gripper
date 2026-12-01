import { useState, useCallback, useRef, useEffect } from 'react'
import { copyTextToClipboard } from '@/lib/clipboard'

interface UseCopyToClipboardReturn {
  /** 是否已复制 */
  copied: boolean
  /** 复制函数 */
  copy: (text: string) => Promise<boolean>
  /** 重置状态 */
  reset: () => void
}

/**
 * 复制到剪贴板的 Hook（自动清理定时器避免竞态与内存泄漏，兼容非 HTTPS 回退）
 */
export function useCopyToClipboard(resetDelay = 2000): UseCopyToClipboardReturn {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      const ok = await copyTextToClipboard(text)
      if (ok) {
        setCopied(true)
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => {
          setCopied(false)
          timerRef.current = null
        }, resetDelay)
        return true
      }
      setCopied(false)
      return false
    },
    [resetDelay]
  )

  const reset = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setCopied(false)
  }, [])

  return { copied, copy, reset }
}
