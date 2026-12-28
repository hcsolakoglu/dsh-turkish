// Offline validation of the dictionary and version overlays: no DSH installation required.
// Fails (exit 1) on anything a user would see as a bug.
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, OVERLAY_TIERS, loadInputs, resolveAll, resolveOverlays } from './build.mjs'

const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/
const placeholderSet = (s) => [...String(s).matchAll(/\{[^}]*\}/g)].map((m) => m[0]).sort().join('|')

const inputs = loadInputs()
const { inventory, memory, overrides, versionOverlays } = inputs
const { resolved, missing, stale } = resolveAll(inputs)
const { unknownTiers: unknownOverlayTiers, unknownKeys: unknownOverlayKeys, malformed: malformedOverlays } = resolveOverlays(inputs)

const reviewedEnglish = new Set(fs.existsSync(path.join(ROOT, 'data/english-by-design.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data/english-by-design.json'), 'utf8')) : [])
const issues = {
  missing,
  stale: [],
  placeholders: [],
  cjk: [],
  invisible: [],
  empty: [],
  nfc: [],
  unreviewedEnglish: [],
  unknownOverlayTiers,
  unknownOverlayKeys,
  malformedOverlays,
  redundantOverlays: [],
}
const brandKept = []

function checkPair(id, source, value, { countBrand = false } = {}) {
  if (placeholderSet(source) !== placeholderSet(value)) issues.placeholders.push(`${id}: ${placeholderSet(source)} ≠ ${placeholderSet(value)}`)
  if (CJK.test(value)) issues.cjk.push(id)
  if (INVISIBLE.test(value)) issues.invisible.push(id)
  if (!value.trim() && source.trim()) issues.empty.push(id)
  if (value.normalize('NFC') !== value) issues.nfc.push(id)
  if (value === source && source.length > 3) {
    const bareId = id.includes(':') ? id.slice(id.indexOf(':') + 1) : id
    if (countBrand) brandKept.push(`${id} = ${JSON.stringify(source)}`)
    if (!reviewedEnglish.has(bareId)) issues.unreviewedEnglish.push(`${id} = ${JSON.stringify(source)}`)
  }
}

for (const ns of Object.keys(inventory)) {
  for (const key of Object.keys(inventory[ns])) {
    const source = inventory[ns][key]
    const value = resolved[ns]?.[key]
    if (value === undefined) continue
    checkPair(`${ns}/${key}`, source, value, { countBrand: true })
  }
}
for (const id of stale) issues.stale.push(id)

// Validate chained version overlays against the parent tier's English source
const chainedEn = {}
for (const ns of Object.keys(inventory)) chainedEn[ns] = { ...inventory[ns] }
let overlayEntries = 0
for (const tier of OVERLAY_TIERS) {
  const tierMap = versionOverlays[tier]
  if (!tierMap || typeof tierMap !== 'object') continue
  for (const ns of Object.keys(tierMap)) {
    for (const key of Object.keys(tierMap[ns])) {
      const rec = tierMap[ns][key]
      if (!rec || typeof rec.en !== 'string' || typeof rec.tr !== 'string') continue
      if (inventory[ns]?.[key] === undefined) continue
      overlayEntries++
      if (chainedEn[ns][key] === rec.en) {
        issues.redundantOverlays.push(`${tier}:${ns}/${key}`)
      }
      checkPair(`${tier}:${ns}/${key}`, rec.en, rec.tr)
      chainedEn[ns][key] = rec.en
    }
  }
}

const total = Object.values(inventory).reduce((a, o) => a + Object.keys(o).length, 0)
const covered = Object.values(resolved).reduce((a, o) => a + Object.keys(o).length, 0)
const failures = Object.values(issues).reduce((a, list) => a + list.length, 0)

console.log(JSON.stringify({
  namespaces: Object.keys(inventory).length,
  keys: total,
  resolved: covered,
  translated: covered - brandKept.length,
  englishByDesign: brandKept.length,
  coverage: `${Math.round((covered / total) * 100)}%`,
  keptEnglish: brandKept.length,
  memoryRecords: Object.values(memory).reduce((a, o) => a + Object.keys(o).length, 0),
  overrideRecords: Object.values(overrides).reduce((a, o) => a + Object.keys(o).length, 0),
  overlayEntries,
  failures,
}))
for (const [name, list] of Object.entries(issues)) {
  if (!list.length) continue
  console.error(`\n${name} (${list.length}):`)
  for (const item of list.slice(0, 15)) console.error('  ' + item)
}
process.exit(failures ? 1 : 0)
