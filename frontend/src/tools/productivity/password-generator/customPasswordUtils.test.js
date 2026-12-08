import { describe, it, expect } from 'vitest'
import { estimateCustomEntropy, generateCustomPassword, parseWords, validateWords } from './customPasswordUtils.js'
import { CHARSETS } from './passwordUtils.js'

const plain = { digits: 0, symbols: 0, randomCase: false, leet: false }

describe('parseWords', () => {
  it('separa por espacios, comas y quita tildes y signos', () => {
    expect(parseWords('José  Ñandú, café;  hola!')).toEqual(['Jose', 'Nandu', 'cafe', 'hola'])
    expect(parseWords('   ')).toEqual([])
  })
})

describe('validateWords', () => {
  it('errores', () => {
    expect(validateWords([]).error).toMatch(/al menos una/)
    expect(validateWords(['a', 'b', 'c', 'd', 'e', 'f']).error).toMatch(/máximo 5/)
    expect(validateWords(['x']).error).toMatch(/corta/)
    expect(validateWords(['a'.repeat(31)]).error).toMatch(/30/)
    expect(validateWords(['luna', 'pizza']).error).toBeNull()
  })
  it('avisa de fechas', () => {
    expect(validateWords(['ana', '1995']).warnings).toHaveLength(1)
    expect(validateWords(['ana', '150395']).warnings).toHaveLength(1)
    expect(validateWords(['ana', 'gato']).warnings).toHaveLength(0)
  })
})

describe('generateCustomPassword', () => {
  it('sin azar en letras: contiene las palabras con mayúscula inicial', () => {
    const p = generateCustomPassword(['luna', 'pizza'], plain)
    expect(['LunaPizza', 'PizzaLuna']).toContain(p)
  })
  it('añade exactamente los números y símbolos pedidos', () => {
    for (let i = 0; i < 100; i++) {
      const p = generateCustomPassword(['luna', 'pizza'], { ...plain, digits: 4, symbols: 2 })
      expect(p).toHaveLength(4 + 5 + 4 + 2)
      expect(p.replace(/[^0-9]/g, '')).toHaveLength(4)
      expect([...p].filter((c) => CHARSETS.symbols.includes(c))).toHaveLength(2)
    }
  })
  it('con sustituciones y mayúsculas mantiene la longitud de las palabras', () => {
    const p = generateCustomPassword(['gatos'], { ...plain, randomCase: true, leet: true })
    expect(p).toHaveLength(5)
    expect(p.toLowerCase()).toMatch(/^g[a4@][t7][o0][s5$]$/)
  })
  it('las contraseñas varían', () => {
    const opts = { digits: 4, symbols: 2, randomCase: true, leet: true }
    const set = new Set(Array.from({ length: 200 }, () => generateCustomPassword(['luna', 'pizza'], opts)))
    expect(set.size).toBeGreaterThan(190)
  })
})

describe('estimateCustomEntropy', () => {
  it('las palabras solas no aportan seguridad', () => {
    expect(estimateCustomEntropy(['luna'], plain)).toBe(0)
  })
  it('cuenta números, símbolos y orden', () => {
    // 4 dígitos (13,3) + orden de 2 piezas (1) = 14
    expect(estimateCustomEntropy(['luna'], { ...plain, digits: 4 })).toBe(14)
  })
  it('más opciones = más bits', () => {
    const a = estimateCustomEntropy(['luna', 'pizza'], { digits: 4, symbols: 2, randomCase: false, leet: false })
    const b = estimateCustomEntropy(['luna', 'pizza'], { digits: 4, symbols: 2, randomCase: true, leet: true })
    expect(b).toBeGreaterThan(a)
  })
})
