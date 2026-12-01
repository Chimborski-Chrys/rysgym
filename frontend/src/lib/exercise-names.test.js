import { describe, it, expect, vi } from 'vitest'

// The cache is read when the module loads, so each case imports a fresh copy over a fake storage.
async function load(cached) {
  vi.resetModules()
  const store = new Map(cached === undefined ? [] : [['gym_exnames_v1', cached]])
  vi.stubGlobal('localStorage', { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) })
  const i18n = await import('./i18n.js')
  const ex = await import('./exercises.js')
  await i18n.setLang('pt')
  return { ...ex, setLang: i18n.setLang, store }
}

describe('admin-edited exercise names', () => {
  it('applies the override in Portuguese only and falls back once removed', async () => {
    const m = await load()
    const [a, b] = m.EXDB
    const original = m.exName(a)
    m.setNameOverrides([{ ex_id: a.id, name: 'nome novo' }])
    expect(m.exName(a.id)).toBe('nome novo')
    expect(m.exName(b)).not.toBe('nome novo')
    expect(JSON.parse(m.store.get('gym_exnames_v1'))).toEqual({ [a.id]: 'nome novo' })
    await m.setLang('en')
    expect(m.exName(a)).toBe(a.n)
    await m.setLang('pt')
    m.setNameOverride(a.id, null)
    expect(m.exName(a)).toBe(original)
  })

  it('reads a valid cache and ignores custom exercises', async () => {
    const m = await load(JSON.stringify({ '0001': 'do cache', c1: 'intruso' }))
    expect(m.exName('0001')).toBe('do cache')
    expect(m.exName({ id: 'c1', n: 'Meu exercício', custom: true })).toBe('Meu exercício')
  })

  it('tolerates an invalid cache', async () => {
    for (const cached of ['{oops', 'null', '"texto"', JSON.stringify({ '0001': 42 }), JSON.stringify({ '0001': '  ' })]) {
      const m = await load(cached)
      expect(m.nameOverride('0001')).toBeUndefined()
    }
  })
})
