// Offline validation of the dictionary: no DSH installation required.
// Fails (exit 1) on anything a user would see as a bug.
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, loadInputs, resolveAll } from './build.mjs'

const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/
const placeholderSet = (s) => [...String(s).matchAll(/\{[^}]*\}/g)].map((m) => m[0]).sort().join('|')

const { inventory, memory, overrides } = loadInputs()
const { resolved, missing, stale } = resolveAll({ inventory, memory, overrides })

const reviewedEnglish = new Set(fs.existsSync(path.join(ROOT, 'data/english-by-design.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data/english-by-design.json'), 'utf8')) : [])
const issues = { missing, stale: [], placeholders: [], cjk: [], invisible: [], empty: [], nfc: [], unreviewedEnglish: [] }
const brandKept = []

for (const ns of Object.keys(inventory)) {
  for (const key of Object.keys(inventory[ns])) {
    const source = inventory[ns][key]
    const value = resolved[ns]?.[key]
    const id = `${ns}/${key}`
    if (value === undefined) continue
    if (placeholderSet(source) !== placeholderSet(value)) issues.placeholders.push(`${id}: ${placeholderSet(source)} ≠ ${placeholderSet(value)}`)
    if (CJK.test(value)) issues.cjk.push(id)
    if (INVISIBLE.test(value)) issues.invisible.push(id)
    if (!value.trim() && source.trim()) issues.empty.push(id)
    if (value.normalize('NFC') !== value) issues.nfc.push(id)
    if (value === source && source.length > 3) {
      brandKept.push(`${id} = ${JSON.stringify(source)}`)
      if (!reviewedEnglish.has(`${ns}/${key}`)) issues.unreviewedEnglish.push(`${id} = ${JSON.stringify(source)}`)
    }
  }
}
for (const id of stale) issues.stale.push(id)

const total = Object.values(inventory).reduce((a, o) => a + Object.keys(o).length, 0)
const covered = Object.values(resolved).reduce((a, o) => a + Object.keys(o).length, 0)
const failures = ['placeholders', 'cjk', 'invisible', 'empty', 'nfc', 'stale', 'unreviewedEnglish'].reduce((a, k) => a + issues[k].length, 0) + issues.missing.length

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
  failures,
}))
for (const [name, list] of Object.entries(issues)) {
  if (!list.length) continue
  console.error(`\n${name} (${list.length}):`)
  for (const item of list.slice(0, 15)) console.error('  ' + item)
}
process.exit(failures ? 1 : 0)
