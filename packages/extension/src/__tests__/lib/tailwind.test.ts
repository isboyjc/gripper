import { describe, it, expect } from 'vitest'
import { stylesToTailwind } from '@/lib/tailwind'

describe('lib/tailwind', () => {
  it('maps flex layout, spacing, radius, color, and typography accurately', () => {
    const classes = stylesToTailwind(
      {
        display: 'flex',
        'flex-direction': 'column',
        'align-items': 'center',
        'justify-content': 'space-between',
        gap: '16px',
        'border-radius': '12px',
        'background-color': 'rgb(59, 130, 246)',
        color: 'rgb(255, 255, 255)',
        'font-size': '14px',
        'font-weight': '600',
      },
      {
        margin: { top: 0, right: 0, bottom: 24, left: 0 },
        border: { top: 1, right: 1, bottom: 1, left: 1 },
        padding: { top: 12, right: 16, bottom: 12, left: 16 },
        content: { width: 200, height: 40 },
      }
    )

    expect(classes).toContain('flex')
    expect(classes).toContain('flex-col')
    expect(classes).toContain('items-center')
    expect(classes).toContain('justify-between')
    expect(classes).toContain('gap-4')
    expect(classes).toContain('px-4')
    expect(classes).toContain('py-3')
    expect(classes).toContain('mb-6')
    expect(classes).toContain('border')
    expect(classes).toContain('rounded-xl')
    expect(classes).toContain('bg-blue-500')
    expect(classes).toContain('text-white')
    expect(classes).toContain('text-sm')
    expect(classes).toContain('font-semibold')
  })

  it('uses arbitrary values for non-scale spacing and radius', () => {
    const classes = stylesToTailwind(
      {
        display: 'grid',
        'grid-template-columns': '100px 200px 100px',
        'border-radius': '10px',
      },
      {
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
        border: { top: 0, right: 0, bottom: 0, left: 0 },
        padding: { top: 13, right: 13, bottom: 13, left: 13 },
        content: { width: 400, height: 100 },
      }
    )

    expect(classes).toContain('grid')
    expect(classes).toContain('grid-cols-3')
    expect(classes).toContain('p-[13px]')
    expect(classes).toContain('rounded-[10px]')
  })
})
