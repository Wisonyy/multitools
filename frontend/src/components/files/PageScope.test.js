import { describe, it, expect } from 'vitest'
import { resolveScope } from './PageScope.jsx'

describe('resolveScope', () => {
  it('todas, una o varias páginas', () => {
    expect(resolveScope('all', '', 10)).toEqual({ pages: undefined, error: null })
    expect(resolveScope('one', '', 10, '4')).toEqual({ pages: [3], error: null })
    expect(resolveScope('one', '', 10, '11').error).toMatch(/entre 1 y 10/)
    expect(resolveScope('one', '', 10, '').error).toMatch(/entre 1 y 10/)
    expect(resolveScope('some', '5, 1-2, 2', 10)).toEqual({ pages: [0, 1, 4], error: null })
    expect(resolveScope('some', '', 10).error).toMatch(/Escribe/)
  })
})
