import { describe, it, expect } from 'vitest'
import { baseName, detectFileKind, formatBytes, moveItem, validateFiles } from './files.js'

const fakeFile = (name, bytes) => new File([new Uint8Array(bytes)], name)
const PDF_HEAD = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]

describe('archivos', () => {
  it('formatea tamaños', () => {
    expect(formatBytes(500)).toBe('500 B')
    expect(formatBytes(1536)).toBe('1,5 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB')
  })

  it('detecta el tipo por su contenido', () => {
    expect(detectFileKind(new Uint8Array(PDF_HEAD))).toBe('pdf')
    expect(detectFileKind(new Uint8Array([0x0a, 0x0a, ...PDF_HEAD]))).toBe('pdf')
    expect(detectFileKind(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg')
    expect(detectFileKind(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe('png')
    expect(detectFileKind(new TextEncoder().encode('MZ ejecutable'))).toBeNull()
  })

  it('valida tipo, tamaño y cantidad aunque la extensión mienta', async () => {
    const { accepted, errors } = await validateFiles(
      [fakeFile('bueno.pdf', PDF_HEAD), fakeFile('falso.pdf', [0x4d, 0x5a, 0, 0, 0]), fakeFile('vacio.pdf', []), fakeFile('extra.pdf', PDF_HEAD)],
      { kinds: ['pdf'], maxSize: 1024, maxFiles: 2, current: 0 },
    )
    expect(accepted.map((a) => a.name)).toEqual(['bueno.pdf', 'extra.pdf'])
    expect(errors).toHaveLength(2)

    const big = await validateFiles([fakeFile('g.pdf', [...PDF_HEAD, ...new Array(2000).fill(0)])], { kinds: ['pdf'], maxSize: 1024, maxFiles: 5 })
    expect(big.errors[0]).toMatch(/máximo/)
  })

  it('nombres y reordenar', () => {
    expect(baseName('Mi factura.final.pdf')).toBe('Mi factura.final')
    expect(baseName('a/b:c.pdf')).toBe('abc')
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  })
})
