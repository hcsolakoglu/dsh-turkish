import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ROOT, OVERLAY_TIERS, loadInputs, resolveAll, resolveOverlays, render } from '../tools/build.mjs'

const inputs = loadInputs()
const { inventory, memory, overrides, versionOverlays } = inputs
const { resolved, missing, stale } = resolveAll(inputs)
const { resolvedOverlays, unknownTiers, unknownKeys, malformed } = resolveOverlays(inputs)
const total = Object.values(inventory).reduce((a, o) => a + Object.keys(o).length, 0)
const covered = Object.values(resolved).reduce((a, o) => a + Object.keys(o).length, 0)

test('every inventory key resolves from memory or overrides', () => {
  assert.deepEqual(missing, [], 'missing keys: ' + missing.slice(0, 10).join(', '))
  assert.deepEqual(stale, [], 'stale keys: ' + stale.slice(0, 10).join(', '))
  assert.equal(covered, total)
})

test('every version overlay entry references a valid key and is well-formed', () => {
  assert.deepEqual(unknownTiers, [], 'unknown overlay tiers: ' + unknownTiers.join(', '))
  assert.deepEqual(unknownKeys, [], 'unknown overlay keys: ' + unknownKeys.slice(0, 10).join(', '))
  assert.deepEqual(malformed, [], 'malformed overlay records: ' + malformed.slice(0, 10).join(', '))
  for (const tier of OVERLAY_TIERS) {
    assert.ok(resolvedOverlays[tier], `missing overlay tier ${tier}`)
  }
  const bad = resolveOverlays({ inventory, versionOverlays: { '0.2.9': { chat: { 'view.chat': { en: 'x', tr: 'y' } } } } })
  assert.deepEqual(bad.unknownTiers, ['0.2.9'])
})

test('placeholders survive translation in base dictionary and every version overlay', () => {
  const set = (s) => [...String(s).matchAll(/\{[^}]*\}/g)].map((m) => m[0]).sort().join('|')
  for (const ns of Object.keys(inventory)) {
    for (const key of Object.keys(inventory[ns])) {
      assert.equal(set(resolved[ns][key]), set(inventory[ns][key]), `${ns}/${key}`)
    }
  }
  for (const tier of OVERLAY_TIERS) {
    for (const [ns, entries] of Object.entries(versionOverlays[tier] ?? {})) {
      for (const [key, rec] of Object.entries(entries)) {
        assert.equal(set(rec.tr), set(rec.en), `${tier}:${ns}/${key}`)
      }
    }
  }
})

test('no CJK, zero-width or non-NFC text in base dictionary or overlays', () => {
  const checkText = (id, value) => {
    assert.ok(!/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(value), `${id} has CJK`)
    assert.ok(!/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/.test(value), `${id} has invisible characters`)
    assert.equal(value.normalize('NFC'), value, `${id} is not NFC`)
  }
  for (const ns of Object.keys(resolved)) {
    for (const key of Object.keys(resolved[ns])) checkText(`${ns}/${key}`, resolved[ns][key])
  }
  for (const tier of OVERLAY_TIERS) {
    for (const [ns, entries] of Object.entries(resolvedOverlays[tier] ?? {})) {
      for (const [key, value] of Object.entries(entries)) checkText(`${tier}:${ns}/${key}`, value)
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
  assert.equal(fs.readFileSync(`${ROOT}/client.js`, 'utf8'), render(sorted, resolvedOverlays))
})
