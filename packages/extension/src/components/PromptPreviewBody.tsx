interface PromptPreviewBodyProps {
  prompt: string
  theme: 'light' | 'dark'
  maxHeight?: number
}

/**
 * 零依赖轻量 Markdown Prompt 语法着色预览（同时兼容 Shadow DOM 与 Side Panel）
 */
export function PromptPreviewBody({
  prompt,
  theme,
  maxHeight = 260,
}: PromptPreviewBodyProps) {
  const isDark = theme === 'dark'
  const text = isDark ? '#e4e4e7' : '#27272a'
  const heading = isDark ? '#fafafa' : '#09090b'
  const muted = isDark ? '#71717a' : '#a1a1aa'
  const codeText = isDark ? '#7dd3fc' : '#0369a1'
  const codeBg = isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.035)'
  const quoteText = isDark ? '#34d399' : '#047857'
  const quoteBorder = isDark ? 'rgba(52, 211, 153, 0.45)' : 'rgba(4, 120, 87, 0.4)'

  const lines = prompt.split('\n')
  const rendered: Array<{
    key: number
    kind: 'h2' | 'h3' | 'fence' | 'code' | 'quote' | 'bullet' | 'plain'
    raw: string
  }> = []

  let inCodeBlock = false
  lines.forEach((raw, idx) => {
    if (raw.startsWith('```')) {
      inCodeBlock = !inCodeBlock
      rendered.push({ key: idx, kind: 'fence', raw })
    } else if (inCodeBlock) {
      rendered.push({ key: idx, kind: 'code', raw })
    } else if (raw.startsWith('## ')) {
      rendered.push({ key: idx, kind: 'h2', raw })
    } else if (raw.startsWith('### ')) {
      rendered.push({ key: idx, kind: 'h3', raw })
    } else if (raw.startsWith('> ')) {
      rendered.push({ key: idx, kind: 'quote', raw })
    } else if (raw.startsWith('- ')) {
      rendered.push({ key: idx, kind: 'bullet', raw })
    } else {
      rendered.push({ key: idx, kind: 'plain', raw })
    }
  })

  return (
    <div
      style={{
        maxHeight: `${maxHeight}px`,
        overflowY: 'auto',
        padding: '10px 11px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '10.5px',
        lineHeight: 1.55,
        color: text,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {rendered.map((line) => {
        if (line.kind === 'h2') {
          return (
            <div key={line.key} style={{ color: heading, fontWeight: 700, marginBottom: '2px' }}>
              {line.raw}
            </div>
          )
        }
        if (line.kind === 'h3') {
          return (
            <div
              key={line.key}
              style={{ color: heading, fontWeight: 700, marginTop: '6px', marginBottom: '2px' }}
            >
              {line.raw}
            </div>
          )
        }
        if (line.kind === 'fence') {
          return (
            <div key={line.key} style={{ color: muted, fontSize: '9.5px' }}>
              {line.raw}
            </div>
          )
        }
        if (line.kind === 'code') {
          return (
            <div
              key={line.key}
              style={{
                backgroundColor: codeBg,
                color: codeText,
                padding: '0 6px',
                borderRadius: '3px',
              }}
            >
              {line.raw || ' '}
            </div>
          )
        }
        if (line.kind === 'quote') {
          return (
            <div
              key={line.key}
              style={{
                marginTop: '6px',
                paddingLeft: '8px',
                borderLeft: `2px solid ${quoteBorder}`,
                color: quoteText,
              }}
            >
              {line.raw}
            </div>
          )
        }
        return (
          <div key={line.key} style={{ minHeight: line.raw ? undefined : '6px' }}>
            {line.raw}
          </div>
        )
      })}
    </div>
  )
}
