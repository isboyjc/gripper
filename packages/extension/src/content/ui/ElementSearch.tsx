import { useState, useEffect, useCallback, useRef } from 'react'
import { Search, ChevronUp, ChevronDown, X } from 'lucide-react'
import { getMessages } from '@/i18n'
import type { Locale } from '@/i18n'
import { generateSelector } from '@/lib/domAnalyzer'
import { isGripperNode, queryAllDeep } from '@/lib/shadowDom'

interface ElementSearchProps {
  isActive: boolean
  onClose: () => void
  onSelectElement: (element: Element) => void
  theme: 'light' | 'dark'
  locale?: Locale
}

interface SearchResult {
  element: Element
}

const IGNORE_TAGS = new Set(['script', 'style', 'link', 'meta', 'head', 'noscript', 'br', 'hr'])

export function ElementSearch({
  isActive,
  onClose,
  onSelectElement,
  theme,
  locale = 'en',
}: ElementSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [, setScrollTick] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const rafRef = useRef<number | null>(null)

  const isDark = theme === 'dark'
  const t = getMessages(locale).search

  const searchElements = useCallback(
    (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setResults([])
        setCurrentIndex(0)
        return
      }

      const q = searchQuery.trim()
      const found: SearchResult[] = []

      // 优先尝试标准 CSS 选择器（含开放 Shadow DOM 内部搜索）
      const allDeep = queryAllDeep(document, 2000)
      try {
        for (const el of allDeep) {
          if (isGripperNode(el)) continue
          if (IGNORE_TAGS.has(el.tagName.toLowerCase())) continue
          if (el.matches(q)) {
            const rect = el.getBoundingClientRect()
            if (rect.width > 0 && rect.height > 0) {
              found.push({ element: el })
            }
          }
        }
      } catch {
        // 非法 CSS 选择器时降级为模糊搜索
      }

      if (found.length === 0) {
        const lowerQ = q.toLowerCase()
        for (const el of allDeep) {
          if (isGripperNode(el)) continue
          const tagName = el.tagName.toLowerCase()
          if (IGNORE_TAGS.has(tagName)) continue
          const id = el.id?.toLowerCase() || ''
          const className = typeof el.className === 'string' ? el.className.toLowerCase() : ''

          if (tagName.includes(lowerQ) || id.includes(lowerQ) || className.includes(lowerQ)) {
            const rect = el.getBoundingClientRect()
            if (rect.width > 0 && rect.height > 0) {
              found.push({ element: el })
            }
          }
        }
      }

      const capped = found.slice(0, 150)
      setResults(capped)
      setCurrentIndex(0)

      if (capped.length > 0) {
        capped[0].element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        onSelectElement(capped[0].element)
      }
    },
    [onSelectElement]
  )

  // 防抖搜索
  useEffect(() => {
    if (!isActive) return
    const timer = setTimeout(() => searchElements(query), 200)
    return () => clearTimeout(timer)
  }, [query, isActive, searchElements])

  // 自动聚焦输入框
  useEffect(() => {
    if (isActive && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isActive])

  // 滚动/缩放时 rAF 刷新高亮框位置（解决平滑滚动后高亮框错位问题）
  useEffect(() => {
    if (!isActive || results.length === 0) return
    const onScrollOrResize = () => {
      if (rafRef.current !== null) return
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        setScrollTick((tick) => tick + 1)
      })
    }
    window.addEventListener('scroll', onScrollOrResize, true)
    window.addEventListener('resize', onScrollOrResize)
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [isActive, results.length])

  const goToPrev = useCallback(() => {
    if (results.length === 0) return
    const newIndex = currentIndex > 0 ? currentIndex - 1 : results.length - 1
    setCurrentIndex(newIndex)
    results[newIndex].element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    onSelectElement(results[newIndex].element)
  }, [results, currentIndex, onSelectElement])

  const goToNext = useCallback(() => {
    if (results.length === 0) return
    const newIndex = currentIndex < results.length - 1 ? currentIndex + 1 : 0
    setCurrentIndex(newIndex)
    results[newIndex].element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    onSelectElement(results[newIndex].element)
  }, [results, currentIndex, onSelectElement])

  const handleClose = useCallback(() => {
    setQuery('')
    setResults([])
    setCurrentIndex(0)
    onClose()
  }, [onClose])

  // 在输入框内部直接处理导航与关闭键，彻底修复 stopPropagation 导致 Esc/Enter 失效的问题
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      handleClose()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (e.shiftKey) goToPrev()
      else goToNext()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      goToPrev()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      goToNext()
    }
  }

  if (!isActive) return null

  const currentSelector =
    results[currentIndex]?.element ? generateSelector(results[currentIndex].element) : null

  const popupStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '64px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 2147483647,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    backgroundColor: isDark ? 'rgba(24, 24, 27, 0.98)' : 'rgba(255, 255, 255, 0.98)',
    backdropFilter: 'blur(20px)',
    border: `1px solid ${isDark ? 'rgba(63, 63, 70, 0.7)' : 'rgba(228, 228, 231, 0.9)'}`,
    borderRadius: '11px',
    boxShadow: isDark ? '0 10px 32px rgba(0, 0, 0, 0.55)' : '0 10px 32px rgba(0, 0, 0, 0.16)',
    pointerEvents: 'auto',
  }

  const inputStyle: React.CSSProperties = {
    width: '220px',
    padding: '6px 10px',
    fontSize: '12.5px',
    fontFamily: 'ui-monospace, SFMono-Regular, monospace',
    backgroundColor: isDark ? 'rgba(39, 39, 42, 0.85)' : 'rgba(244, 244, 245, 0.9)',
    color: isDark ? '#fafafa' : '#18181b',
    border: `1px solid ${isDark ? 'rgba(63, 63, 70, 0.6)' : 'rgba(228, 228, 231, 0.9)'}`,
    borderRadius: '7px',
    outline: 'none',
  }

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '26px',
    height: '26px',
    backgroundColor: 'transparent',
    color: isDark ? 'rgba(161, 161, 170, 0.95)' : 'rgba(113, 113, 122, 0.95)',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  }

  return (
    <>
      <div style={popupStyle}>
        <Search size={15} style={{ color: isDark ? '#a1a1aa' : '#71717a', flexShrink: 0 }} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          style={inputStyle}
        />

        {query.trim() && (
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'ui-monospace, monospace',
              color: results.length > 0 ? (isDark ? '#e4e4e7' : '#27272a') : '#ef4444',
              minWidth: '46px',
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
            title={currentSelector || undefined}
          >
            {results.length > 0 ? `${currentIndex + 1} / ${results.length}` : t.noMatches}
          </span>
        )}

        {results.length > 0 && (
          <>
            <button
              type="button"
              onClick={goToPrev}
              style={btnStyle}
              title={`${t.previousResult} (↑ / Shift+Enter)`}
              aria-label={t.previousResult}
            >
              <ChevronUp size={15} />
            </button>
            <button
              type="button"
              onClick={goToNext}
              style={btnStyle}
              title={`${t.nextResult} (↓ / Enter)`}
              aria-label={t.nextResult}
            >
              <ChevronDown size={15} />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handleClose}
          style={btnStyle}
          title={`${t.close} (Esc)`}
          aria-label={t.close}
        >
          <X size={15} />
        </button>
      </div>

      {/* 实时高亮匹配节点 */}
      <div style={{ position: 'fixed', top: 0, left: 0, pointerEvents: 'none', zIndex: 2147483645 }}>
        {results.map((result, index) => {
          if (!result.element.isConnected) return null
          const rect = result.element.getBoundingClientRect()
          const isCurrent = index === currentIndex

          if (
            rect.bottom < 0 ||
            rect.top > window.innerHeight ||
            rect.right < 0 ||
            rect.left > window.innerWidth
          ) {
            return null
          }

          return (
            <div
              key={index}
              style={{
                position: 'fixed',
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                border: `2px solid ${isCurrent ? '#ef4444' : '#3b82f6'}`,
                backgroundColor: isCurrent ? 'rgba(239, 68, 68, 0.14)' : 'rgba(59, 130, 246, 0.08)',
                boxSizing: 'border-box',
              }}
            />
          )
        })}
      </div>
    </>
  )
}
