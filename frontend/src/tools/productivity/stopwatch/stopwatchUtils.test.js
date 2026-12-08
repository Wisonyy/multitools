import { describe, it, expect } from 'vitest'
import { elapsed, formatTime, formatTimeText, initialState, lap, lapDetails, pause, reset, start } from './stopwatchUtils.js'

describe('cronómetro', () => {
  it('cuenta el tiempo desde el inicio', () => {
    const s = start(initialState, 1000)
    expect(elapsed(s, 3500)).toBe(2500)
  })
  it('pausar conserva el tiempo y reanudar sigue sumando', () => {
    let s = start(initialState, 0)
    s = pause(s, 2000) // 2 s
    expect(elapsed(s, 10000)).toBe(2000) // pausado: no avanza
    s = start(s, 10000)
    expect(elapsed(s, 11500)).toBe(3500)
  })
  it('acciones repetidas no rompen el estado', () => {
    let s = start(initialState, 0)
    expect(start(s, 500)).toBe(s)
    s = pause(s, 1000)
    expect(pause(s, 2000)).toBe(s)
    expect(lap(s, 2000)).toBe(s) // no hay vueltas en pausa
  })
  it('vueltas', () => {
    let s = start(initialState, 0)
    s = lap(s, 10000)
    s = lap(s, 18000)
    s = lap(s, 30000)
    const laps = lapDetails(s.laps)
    expect(laps.map((l) => l.time)).toEqual([10000, 8000, 12000])
    expect(laps[1].best).toBe(true)
    expect(laps[2].worst).toBe(true)
  })
  it('reiniciar vuelve al estado inicial', () => {
    expect(reset()).toEqual(initialState)
  })
})

describe('formatTime', () => {
  it('minutos, segundos y centésimas', () => {
    expect(formatTime(0)).toEqual({ main: '00:00', fraction: '00' })
    expect(formatTime(83456)).toEqual({ main: '01:23', fraction: '45' })
  })
  it('con horas', () => {
    expect(formatTime(3723450)).toEqual({ main: '1:02:03', fraction: '45' })
    expect(formatTimeText(3723450)).toBe('1:02:03,45')
  })
})
