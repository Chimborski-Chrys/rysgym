import { describe, it, expect } from 'vitest'
import { keepsLocalState } from './session.js'

describe('keepsLocalState', () => {
  it('convidado (sem dono) e o próprio dono mantêm o estado local', () => {
    expect(keepsLocalState(null, 'a')).toBe(true)
    expect(keepsLocalState('a', 'a')).toBe(true)
  })
  it('outra conta descarta o estado local', () => {
    expect(keepsLocalState('a', 'b')).toBe(false)
  })
})
