/**
 * 健壮的跨环境文本复制工具
 * 优先使用现代 Clipboard API，在非 HTTPS / 无焦点页面自动回退 execCommand('copy')
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // 回退到传统 textarea 复制（处理非安全上下文或短暂失焦）
    }
  }

  if (typeof document === 'undefined' || !document.body) return false

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.setAttribute('data-gripper-ignore', 'true')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.left = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}
