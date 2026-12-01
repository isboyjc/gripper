import { useState, useMemo, useEffect } from 'react'
import {
  Download,
  Copy,
  Check,
  X,
  Image as ImageIcon,
  FileCode,
  FileText,
  File,
  Filter,
  Video,
  Music,
  MapPin,
} from 'lucide-react'
import JSZip from 'jszip'
import { CollapsibleSection } from '../components'
import { cn } from '@/lib/utils'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import type { AssetInfo } from '@/types'
import type { I18nMessages } from '@/i18n'

interface AssetsListProps {
  title?: string
  assets?: AssetInfo[]
  expanded: boolean
  onToggle: () => void
  t?: I18nMessages['sidepanel']
}

type AssetType = 'all' | 'image' | 'svg' | 'video' | 'audio'

const CHECKERBOARD_BG: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(128,128,128,0.18) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.18) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.18) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.18) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
}

function svgToJsx(svg: string): string {
  return svg
    .replace(/\sclass=/g, ' className=')
    .replace(/\sfor=/g, ' htmlFor=')
    .replace(/\sstroke-width=/g, ' strokeWidth=')
    .replace(/\sstroke-linecap=/g, ' strokeLinecap=')
    .replace(/\sstroke-linejoin=/g, ' strokeLinejoin=')
    .replace(/\sfill-rule=/g, ' fillRule=')
    .replace(/\sclip-rule=/g, ' clipRule=')
    .replace(/\sfill-opacity=/g, ' fillOpacity=')
    .replace(/\sstroke-opacity=/g, ' strokeOpacity=')
    .replace(/\sxmlns:xlink=/g, ' xmlnsXlink=')
}

async function downloadSvgAsPng(svgDataUrl: string, size?: { width: number; height: number }) {
  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = reject
    img.src = svgDataUrl
  })
  const w = Math.max(size?.width || img.naturalWidth || 128, 64) * 2
  const h = Math.max(size?.height || img.naturalHeight || 128, 64) * 2
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(img, 0, 0, w, h)
  const pngUrl = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = pngUrl
  a.download = `gripper-icon-${Date.now()}.png`
  a.click()
}

function getAssetFormat(url: string, type?: string): string {
  if (type === 'video') {
    if (url.startsWith('data:video/mp4')) return 'MP4'
    if (url.startsWith('data:video/webm')) return 'WEBM'
    if (url.startsWith('data:video/ogg')) return 'OGG'
    const ext = url.split('?')[0].split('.').pop()?.toUpperCase()
    if (ext && ['MP4', 'WEBM', 'OGG', 'MOV', 'AVI', 'MKV', 'M4V'].includes(ext)) return ext
    return 'VIDEO'
  }
  if (type === 'audio') {
    const ext = url.split('?')[0].split('.').pop()?.toUpperCase()
    if (ext && ['MP3', 'WAV', 'OGG', 'AAC', 'FLAC', 'M4A'].includes(ext)) return ext
    return 'AUDIO'
  }
  if (type === 'svg' || url.startsWith('data:image/svg')) return 'SVG'
  if (url.startsWith('data:image/png')) return 'PNG'
  if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) return 'JPG'
  if (url.startsWith('data:image/webp')) return 'WEBP'
  const ext = url.split('?')[0].split('.').pop()?.toUpperCase()
  if (ext && ['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP', 'SVG', 'ICO', 'BMP', 'AVIF'].includes(ext)) {
    return ext === 'JPEG' ? 'JPG' : ext
  }
  return 'IMAGE'
}

function AssetIcon({ type, format }: { type: string; format?: string }) {
  if (type === 'svg' || format === 'SVG') return <FileCode size={18} className="text-info" />
  if (type === 'video') return <Video size={18} className="text-purple-500" />
  if (type === 'audio') return <Music size={18} className="text-orange-500" />
  if (type === 'image') return <ImageIcon size={18} className="text-emerald-500" />
  if (type === 'font') return <FileText size={18} className="text-amber-500" />
  return <File size={18} className="text-muted-foreground" />
}

function PreviewModal({
  asset,
  onClose,
  t,
}: {
  asset: AssetInfo
  onClose: () => void
  t?: I18nMessages['sidepanel']
}) {
  const { copied, copy } = useCopyToClipboard()
  const [copiedMode, setCopiedMode] = useState<'svg' | 'jsx' | 'uri' | null>(null)
  const format = getAssetFormat(asset.url, asset.type)
  const isVideo = asset.type === 'video'
  const isAudio = asset.type === 'audio'
  const isSvg = asset.type === 'svg' || format === 'SVG'

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const triggerCopy = (mode: 'svg' | 'jsx' | 'uri', text: string) => {
    void copy(text)
    setCopiedMode(mode)
    setTimeout(() => setCopiedMode(null), 1500)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t?.preview || 'Preview'}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="relative bg-background rounded-xl overflow-hidden border border-border w-full max-w-[360px] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="absolute top-2 right-2 p-1.5 rounded-md bg-muted/90 hover:bg-accent transition-colors z-10 cursor-pointer"
        >
          <X size={15} />
        </button>

        <div
          className="relative overflow-hidden flex items-center justify-center p-4"
          style={{
            height: isAudio ? '110px' : '220px',
            ...(isSvg ? CHECKERBOARD_BG : {}),
          }}
        >
          {isVideo ? (
            <video src={asset.url} controls className="max-w-full max-h-full object-contain" />
          ) : isAudio ? (
            <div className="flex flex-col items-center gap-2 w-full">
              <Music size={28} className="text-orange-500" />
              <audio src={asset.url} controls className="w-full" />
            </div>
          ) : (
            <img
              src={asset.url}
              alt=""
              className={cn(
                'relative z-10 object-contain',
                isSvg ? 'max-w-[65%] max-h-[65%]' : 'max-w-full max-h-full'
              )}
            />
          )}
        </div>

        <div className="p-3 bg-muted border-t border-border space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              {asset.size && (
                <span className="text-foreground font-mono">
                  {asset.size.width}×{asset.size.height}
                </span>
              )}
              <span className="text-muted-foreground font-mono">{format}</span>
            </div>

            {!isSvg && (
              <button
                type="button"
                onClick={() => copy(asset.url)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-background border border-border text-xs hover:bg-accent cursor-pointer"
              >
                {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />}
                <span>{copied ? t?.copied || 'Copied' : t?.copyUrl || 'Copy URL'}</span>
              </button>
            )}
          </div>

          {/* SVG 专属增强工具条：Copy SVG / Copy JSX / Data URI / Export PNG */}
          {isSvg && asset.content && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => triggerCopy('svg', asset.content!)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] bg-background border border-border hover:bg-accent cursor-pointer"
              >
                {copiedMode === 'svg' ? <Check size={11} className="text-success" /> : <Copy size={11} />}
                <span>{copiedMode === 'svg' ? t?.copied || 'Copied' : t?.copySvg || 'Copy SVG'}</span>
              </button>
              <button
                type="button"
                onClick={() => triggerCopy('jsx', svgToJsx(asset.content!))}
                className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] bg-background border border-border hover:bg-accent cursor-pointer"
              >
                {copiedMode === 'jsx' ? <Check size={11} className="text-success" /> : <FileCode size={11} />}
                <span>{copiedMode === 'jsx' ? t?.copied || 'Copied' : t?.copyJsx || 'Copy JSX'}</span>
              </button>
              <button
                type="button"
                onClick={() => triggerCopy('uri', asset.url)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] bg-background border border-border hover:bg-accent cursor-pointer"
              >
                {copiedMode === 'uri' ? <Check size={11} className="text-success" /> : <Copy size={11} />}
                <span>{copiedMode === 'uri' ? t?.copied || 'Copied' : t?.copyDataUri || 'Data URI'}</span>
              </button>
              <button
                type="button"
                onClick={() => void downloadSvgAsPng(asset.url, asset.size)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] bg-primary text-primary-foreground cursor-pointer"
              >
                <Download size={11} />
                <span>{t?.downloadPng || 'PNG'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function AssetItem({
  asset,
  onSelect,
  isSelected,
  t,
}: {
  asset: AssetInfo
  onSelect: () => void
  isSelected: boolean
  t?: I18nMessages['sidepanel']
}) {
  const [showPreview, setShowPreview] = useState(false)
  const [imgError, setImgError] = useState(false)
  const { copied, copy } = useCopyToClipboard()

  const format = getAssetFormat(asset.url, asset.type)
  const isVideo = asset.type === 'video'
  const isAudio = asset.type === 'audio'
  const isSvg = asset.type === 'svg' || format === 'SVG'

  const getCopyContent = () => (asset.content ? asset.content : asset.url)

  const handleDownload = async () => {
    try {
      const response = await fetch(asset.url)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      let filename = 'asset'
      if (!asset.url.startsWith('data:')) {
        filename = asset.url.split('/').pop()?.split('?')[0] || 'asset'
      }
      if (!filename.includes('.')) filename += `.${format.toLowerCase()}`
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const handleLocate = () => {
    if (!asset.selector) return
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id && asset.selector) {
        chrome.tabs
          .sendMessage(tabs[0].id, { type: 'LOCATE_ELEMENT', selector: asset.selector })
          .catch(() => {})
      }
    })
  }

  return (
    <>
      <div
        onClick={onSelect}
        className={cn(
          'flex items-center gap-2.5 p-2 bg-muted rounded-lg transition-colors cursor-pointer',
          isSelected ? 'ring-2 ring-foreground' : 'border border-border/50 hover:border-border'
        )}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setShowPreview(true)
          }}
          aria-label={t?.preview || 'Preview'}
          style={isSvg ? CHECKERBOARD_BG : undefined}
          className="w-11 h-11 rounded bg-background flex items-center justify-center overflow-hidden shrink-0 hover:ring-2 ring-primary transition-all relative cursor-pointer"
        >
          {isVideo ? (
            <Video size={20} className="text-purple-500" />
          ) : isAudio ? (
            <Music size={20} className="text-orange-500" />
          ) : !imgError && asset.url ? (
            <img
              src={asset.url}
              alt=""
              className={cn('object-contain', isSvg ? 'w-6 h-6' : 'w-full h-full p-0.5')}
              onError={() => setImgError(true)}
            />
          ) : (
            <AssetIcon type={asset.type} format={format} />
          )}
        </button>

        <div className="flex-1 min-w-0">
          {asset.size && (
            <div className="text-xs text-foreground font-mono">
              {asset.size.width}×{asset.size.height}
            </div>
          )}
          <div className="text-[11px] text-muted-foreground font-mono uppercase">{format}</div>
        </div>

        <div className="flex items-center gap-0.5">
          {asset.selector && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleLocate()
              }}
              className="p-1.5 rounded text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              aria-label={t?.locateInPage || 'Locate in Page'}
              title={t?.locateInPage || 'Locate in Page'}
            >
              <MapPin size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              void copy(getCopyContent())
            }}
            className="p-1.5 rounded text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            aria-label={t?.copy || 'Copy'}
            title={isSvg ? t?.copySvg || 'Copy SVG' : t?.copyUrl || 'Copy URL'}
          >
            {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              void handleDownload()
            }}
            className="p-1.5 rounded text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            aria-label={t?.download || 'Download'}
            title={t?.download || 'Download'}
          >
            <Download size={13} />
          </button>
        </div>
      </div>

      {showPreview && (
        <PreviewModal asset={asset} onClose={() => setShowPreview(false)} t={t} />
      )}
    </>
  )
}

export function AssetsList({ title = 'Assets', assets, expanded, onToggle, t }: AssetsListProps) {
  const [showAll, setShowAll] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [filter, setFilter] = useState<AssetType>('all')
  const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set())
  const { copied, copy } = useCopyToClipboard()

  const safeAssets = useMemo(() => assets ?? [], [assets])

  const counts = useMemo(
    () => ({
      all: safeAssets.length,
      image: safeAssets.filter((a) => a.type === 'image').length,
      svg: safeAssets.filter((a) => a.type === 'svg').length,
      video: safeAssets.filter((a) => a.type === 'video').length,
      audio: safeAssets.filter((a) => a.type === 'audio').length,
    }),
    [safeAssets]
  )

  const activeFilter: AssetType =
    filter !== 'all' && counts[filter] === 0 ? 'all' : filter

  const filteredAssets = useMemo(() => {
    if (activeFilter === 'all') return safeAssets
    return safeAssets.filter((a) => a.type === activeFilter)
  }, [safeAssets, activeFilter])

  if (safeAssets.length === 0) return null

  const validSelected = filteredAssets.filter((a) => selectedUrls.has(a.url))
  const hasSelection = validSelected.length > 0
  const isAllSelected = validSelected.length === filteredAssets.length && filteredAssets.length > 0

  const VISIBLE_COUNT = 3
  const hasMore = filteredAssets.length > VISIBLE_COUNT
  const visibleItems = showAll ? filteredAssets : filteredAssets.slice(0, VISIBLE_COUNT)

  const toggleSelect = (url: string) => {
    setSelectedUrls((prev) => {
      const next = new Set(prev)
      if (next.has(url)) next.delete(url)
      else next.add(url)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedUrls(new Set())
    } else {
      setSelectedUrls(new Set(filteredAssets.map((a) => a.url)))
    }
  }

  const handleDownload = async () => {
    if (isDownloading || filteredAssets.length === 0) return
    setIsDownloading(true)
    try {
      const targetAssets = hasSelection ? validSelected : filteredAssets
      const zip = new JSZip()
      const folder = zip.folder('assets')
      const usedNames = new Map<string, number>()

      for (let i = 0; i < targetAssets.length; i++) {
        const asset = targetAssets[i]
        try {
          const response = await fetch(asset.url)
          const blob = await response.blob()
          const format = getAssetFormat(asset.url, asset.type).toLowerCase()
          let rawName = `asset-${i + 1}`
          if (!asset.url.startsWith('data:')) {
            rawName = asset.url.split('/').pop()?.split('?')[0] || rawName
          }
          if (!rawName.includes('.')) rawName += `.${format}`

          // 自动去重同名文件，避免覆盖
          const count = usedNames.get(rawName) || 0
          usedNames.set(rawName, count + 1)
          const finalName =
            count === 0
              ? rawName
              : rawName.replace(/(\.[^.]+)$/, `-${count + 1}$1`)

          folder?.file(finalName, blob)
        } catch (error) {
          console.error(`Failed to add ${asset.url} to zip:`, error)
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(zipBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gripper-assets-${Date.now()}.zip`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setIsDownloading(false)
    }
  }

  const handleCopySelected = () => {
    const content = validSelected.map((a) => (a.content ? a.content : a.url)).join('\n')
    void copy(content)
  }

  const allFilterOptions: Array<{ value: AssetType; label: string; count: number }> = [
    { value: 'all', label: `${t?.filterAll || 'All'} (${counts.all})`, count: counts.all },
    { value: 'image', label: `${t?.filterImage || 'Image'} (${counts.image})`, count: counts.image },
    { value: 'svg', label: `SVG (${counts.svg})`, count: counts.svg },
    { value: 'video', label: `${t?.filterVideo || 'Video'} (${counts.video})`, count: counts.video },
    { value: 'audio', label: `${t?.filterAudio || 'Audio'} (${counts.audio})`, count: counts.audio },
  ]
  const filterOptions = allFilterOptions.filter((opt) => opt.value === 'all' || opt.count > 0)

  return (
    <CollapsibleSection
      title={`${safeAssets.length} ${title}`}
      expanded={expanded}
      onToggle={onToggle}
      action={
        <div className="flex items-center gap-1">
          {validSelected.length > 1 && (
            <button
              type="button"
              onClick={handleCopySelected}
              className="text-xs px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {copied ? t?.copied || 'Copied' : `${t?.copy || 'Copy'} (${validSelected.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={isDownloading || filteredAssets.length === 0}
            className={cn(
              'text-xs px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer',
              (isDownloading || filteredAssets.length === 0) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isDownloading
              ? '...'
              : hasSelection
                ? `${t?.download || 'Download'} (${validSelected.length})`
                : t?.downloadAll || 'Download All'}
          </button>
        </div>
      }
    >
      <div className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            <Filter size={12} className="text-muted-foreground" />
            {filterOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setFilter(opt.value)
                  setSelectedUrls(new Set())
                }}
                className={cn(
                  'text-[11px] px-2 py-0.5 rounded transition-colors cursor-pointer',
                  activeFilter === opt.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {hasSelection && (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {isAllSelected ? t?.deselectAll || 'Deselect All' : t?.selectAll || 'Select All'}
            </button>
          )}
        </div>

        <div className="space-y-2">
          {visibleItems.map((asset) => (
            <AssetItem
              key={asset.url}
              asset={asset}
              onSelect={() => toggleSelect(asset.url)}
              isSelected={selectedUrls.has(asset.url)}
              t={t}
            />
          ))}

          {hasMore && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="text-xs text-muted-foreground hover:text-foreground underline transition-colors cursor-pointer"
            >
              {showAll
                ? t?.collapse || 'Collapse'
                : `${t?.showAll || 'Show all'} (${filteredAssets.length - VISIBLE_COUNT} ${t?.more || 'more'})`}
            </button>
          )}
        </div>
      </div>
    </CollapsibleSection>
  )
}
