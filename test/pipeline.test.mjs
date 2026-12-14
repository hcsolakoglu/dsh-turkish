import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ROOT, loadInputs, resolveAll, render } from '../tools/build.mjs'

const { inventory, memory, overrides } = loadInputs()
const { resolved, missing, stale } = resolveAll({ inventory, memory, overrides })
const total = Object.values(inventory).reduce((a, o) => a + Object.keys(o).length, 0)
const covered = Object.values(resolved).reduce((a, o) => a + Object.keys(o).length, 0)

test('every inventory key resolves from memory or overrides', () => {
  assert.deepEqual(missing, [], 'missing keys: ' + missing.slice(0, 10).join(', '))
  assert.deepEqual(stale, [], 'stale keys: ' + stale.slice(0, 10).join(', '))
  assert.equal(covered, total)
})

test('placeholders survive translation', () => {
  const set = (s) => [...String(s).matchAll(/\{[^}]*\}/g)].map((m) => m[0]).sort().join('|')
  for (const ns of Object.keys(inventory)) {
    for (const key of Object.keys(inventory[ns])) {
      assert.equal(set(resolved[ns][key]), set(inventory[ns][key]), `${ns}/${key}`)
    }
  }
})

test('no CJK, zero-width or non-NFC text', () => {
  for (const ns of Object.keys(resolved)) {
    for (const key of Object.keys(resolved[ns])) {
      const value = resolved[ns][key]
      assert.ok(!/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(value), `${ns}/${key} has CJK`)
      assert.ok(!/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/.test(value), `${ns}/${key} has invisible characters`)
      assert.equal(value.normalize('NFC'), value, `${ns}/${key} is not NFC`)
    }
  }
})

test('committed client.js is the fresh template render', () => {
  const sorted = {}
  for (const ns of Object.keys(resolved).sort()) {
    if (!Object.keys(resolved[ns]).length) continue
    sorted[ns] = {}
    for (const key of Object.keys(resolved[ns]).sort()) sorted[ns][key] = resolved[ns][key]
  }
  assert.equal(fs.readFileSync(`${ROOT}/client.js`, 'utf8'), render(sorted))
})
