import { describe, it, expect } from 'vitest'
import { mapAdminRow, mapAdminDetail } from './admin.js'

describe('mapAdminRow', () => {
  it('converte a data de sincronização para ms e trata campos nulos', () => {
    const r = mapAdminRow({ id: 'a', name: null, created_at: '2025-01-01', disabled: false, is_admin: true, workouts: 0, last_workout: null, last_sync: '2025-01-02T00:00:00Z' })
    expect(r).toMatchObject({ name: '', admin: true, lastWorkout: null, lastSync: Date.parse('2025-01-02T00:00:00Z') })
    expect(mapAdminRow({ id: 'b', last_sync: null }).lastSync).toBe(0)
  })
})

describe('mapAdminDetail', () => {
  it('resume rotinas e inverte os treinos (mais novo primeiro)', () => {
    const d = mapAdminDetail({
      user: { id: 'a', name: '' }, unit: 'kg', lastSync: null,
      routines: [{ id: 'r', name: 'Push', emoji: 'barbell', ex: [{}, {}] }],
      workouts: [{ id: 1 }, { id: 2 }],
    })
    expect(d.routines).toEqual([{ id: 'r', name: 'Push', count: 2 }])
    expect(d.workouts.map(w => w.id)).toEqual(['2', '1'])
    expect(d.lastSync).toBe(0)
  })

  it('neutraliza treinos e rotinas malformados (estado vem de outra pessoa)', () => {
    const d = mapAdminDetail({
      user: { id: 'a', name: 'x' }, unit: '<b>', lastSync: null,
      routines: [null, 'x', { id: 1, name: { a: 1 }, ex: 'abc' }],
      workouts: [null, { id: {}, name: { a: 1 }, d: '<img>', entries: 5, prs: 'zz' }],
    })
    expect(d.unit).toBe('kg')
    expect(d.routines).toEqual([{ id: '1', name: '', count: 0 }])
    expect(d.workouts).toEqual([{ id: '', name: '', d: '', start: 0, end: 0, sets: 0, vol: 0, prs: 0 }])
  })
})
