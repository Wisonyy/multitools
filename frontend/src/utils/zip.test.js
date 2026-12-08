import { describe, it, expect } from 'vitest'
import { unzipSync } from 'fflate'
import { makeZip } from './zip.js'

describe('zip', () => {
  it('empaqueta archivos y evita nombres repetidos', () => {
    const zip = makeZip([
      { name: 'a.pdf', data: new Uint8Array([1]) },
      { name: 'a.pdf', data: new Uint8Array([2]) },
    ])
    const files = unzipSync(zip)
    expect(Object.keys(files)).toEqual(['a.pdf', 'a (2).pdf'])
    expect(files['a (2).pdf'][0]).toBe(2)
  })
})
