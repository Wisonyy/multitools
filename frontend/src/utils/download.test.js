import { describe, it, expect } from 'vitest'
import { toCsv } from './download.js'

describe('toCsv', () => {
  it('usa ; como separador, BOM y escapa comillas', () => {
    const csv = toCsv(['A', 'B'], [['1,5', 'texto "x"'], ['a;b', '']])
    expect(csv.startsWith('﻿')).toBe(true)
    expect(csv.slice(1).split('\r\n')).toEqual(['A;B', '1,5;"texto ""x"""', '"a;b";'])
  })
})
