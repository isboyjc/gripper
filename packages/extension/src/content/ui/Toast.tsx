import { useState, useRef, useEffect } from 'react'
import { Check, Copy, Download, X } from 'lucide-react'
import type { I18nMessages } from '@/i18n'

export interface ToastPayload {
  id: number
  message: string
  colorSwatch?: string
  screenshot?: {
    dataUrl: string
    filename: string
  }
}

interface ToastProps {
  toast: ToastPayload | null
  theme: 'light' | 'dark'
  t: I18nMessages['screenshot']
  onDismiss: () => void
  onCopyImage?: (dataUrl: string) => Promise<boolean>
  onDownloadImage?: (dataUrl: string, filename: string) => void
}

export function Toast({
  toast,
  theme,
  t,
  onDismiss,
  onCopyImage,
  onDownloadImage,
}: ToastProps) {
  const [copiedToastId, setCopiedToastId] = useState<number | null>(null)
  const [downloadedToastId, setDownloadedToastId] = useState<number | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dlTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      if (dlTimerRef.current) clearTimeout(dlTimerRef.current)
    }
  }, [])

  if (!toast) return null

  const imageCopied = copiedToastId === toast.id
  const downloaded = downloadedToastId === toast.id

  const isDark = theme === 'dark'
  const bg = isDark ? 'rgba(20, 20, 24, 0.96)' : 'rgba(255, 255, 255, 0.97)'
  const border = isDark ? 'rgba(63, 63, 70, 0.7)' : 'rgba(228, 228, 231, 0.95)'
  const text = isDark ? '#fafafa' : '#09090b'
  const muted = isDark ? '#a1a1aa' : '#71717a'

  const handleCopyImg = async () => {
    if (!toast.screenshot || !onCopyImage) return
    const currentId = toast.id
    const ok = await onCopyImage(toast.screenshot.dataUrl)
    if (ok) {
      setCopiedToastId(currentId)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => {
        setCopiedToastId((prev) => (prev === currentId ? null : prev))
        copyTimerRef.current = null
      }, 1800)
    }
  }

  const handleDownload = () => {
    if (!toast.screenshot || !onDownloadImage) return
    const currentId = toast.id
    onDownloadImage(toast.screenshot.dataUrl, toast.screenshot.filename)
    setDownloadedToastId(currentId)
    if (dlTimerRef.current) clearTimeout(dlTimerRef.current)
    dlTimerRef.current = setTimeout(() => {
      setDownloadedToastId((prev) => (prev === currentId ? null : prev))
      dlTimerRef.current = null
    }, 1800)
  }

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: '16px',
        right: '16px',
        zIndex: 2147483647,
        width: toast.screenshot ? '276px' : undefined,
        maxWidth: toast.screenshot ? 'calc(100vw - 32px)' : '340px',
        backgroundColor: bg,
        color: text,
        border: `1px solid ${border}`,
        borderRadius: '12px',
        boxShadow: isDark
          ? '0 12px 32px -6px rgba(0,0,0,0.65)'
          : '0 12px 32px -6px rgba(0,0,0,0.16)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        padding: toast.screenshot ? '10px' : '9px 14px',
        pointerEvents: 'auto',
      }}
    >
      {toast.screenshot ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>{toast.message}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '22px',
                height: '22px',
                border: 'none',
                borderRadius: '6px',
                background: 'transparent',
                color: muted,
                cursor: 'pointer',
              }}
            >
              <X size={13} />
            </button>
          </div>
          <div
            style={{
              borderRadius: '8px',
              overflow: 'hidden',
              border: `1px solid ${border}`,
              backgroundColor: isDark ? '#09090b' : '#f4f4f5',
              maxHeight: '130px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src={toast.screenshot.dataUrl}
              alt="Screenshot preview"
              style={{ maxWidth: '100%', maxHeight: '130px', objectFit: 'contain' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <button
              type="button"
              onClick={handleCopyImg}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                height: '32px',
                padding: '0 10px',
                fontSize: '11.5px',
                fontWeight: 600,
                borderRadius: '7px',
                border: 'none',
                backgroundColor: imageCopied ? '#16a34a' : '#3b82f6',
                color: '#ffffff',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {imageCopied ? (
                <Check size={12} style={{ flexShrink: 0 }} />
              ) : (
                <Copy size={12} style={{ flexShrink: 0 }} />
              )}
              <span>{imageCopied ? t.imageCopied : t.copyImage}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                height: '32px',
                padding: '0 10px',
                fontSize: '11.5px',
                fontWeight: 600,
                borderRadius: '7px',
                border: `1px solid ${border}`,
                backgroundColor: isDark ? '#27272a' : '#f4f4f5',
                color: text,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {downloaded ? (
                <Check size={12} style={{ color: '#22c55e', flexShrink: 0 }} />
              ) : (
                <Download size={12} style={{ flexShrink: 0 }} />
              )}
              <span>{downloaded ? t.downloaded : t.downloadPng}</span>
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {toast.colorSwatch ? (
            <span
              style={{
                width: '15px',
                height: '15px',
                borderRadius: '4px',
                backgroundColor: toast.colorSwatch,
                border: '1px solid rgba(128,128,128,0.4)',
                flexShrink: 0,
              }}
            />
          ) : (
            <Check size={14} style={{ color: '#22c55e', flexShrink: 0 }} />
          )}
          <span
            style={{
              fontSize: '12px',
              fontWeight: 500,
              fontFamily: toast.colorSwatch ? 'ui-monospace, SFMono-Regular, monospace' : 'inherit',
            }}
          >
            {toast.message}
          </span>
        </div>
      )}
    </div>
  )
}
