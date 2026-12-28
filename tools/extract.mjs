// Developer tool: rebuild data/en-inventory.json from an installed DSH and report the drift.
// Requires a local DSH installation; the published package and its CI never need one.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseObject, skipTrivia, resolvePath } from './parse.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const rootIndex = args.indexOf('--dsh-root')
const dshRoot = rootIndex !== -1 ? args[rootIndex + 1] : process.env.DSH_ROOT
if (!dshRoot) {
  console.error('usage: node tools/extract.mjs --dsh-root <installed @deepseek-ai/dsh directory> [--apply] [--merge]')
  console.error('  (that directory contains node_modules/@deepseek-ai)')
  process.exit(2)
}
const PKG_ROOT = path.join(dshRoot, 'node_modules/@deepseek-ai')
if (!fs.existsSync(PKG_ROOT)) { console.error('not a DSH installation:', dshRoot); process.exit(2) }
const apply = args.includes('--apply')
const merge = args.includes('--merge')
const read = (f) => fs.readFileSync(f, 'utf8')

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if ((entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) && !entry.name.endsWith('.d.ts')) out.push(full)
  }
  return out
}

const result = {}
const problems = []

/** Join a literal-only concatenation such as `'a ' + 'b'`; null when not literal-only. */
function evalConcat(expr) {
  const parts = expr.split('+').map((part) => part.trim())
  if (parts.length < 2) return null
  let out = ''
  for (const part of parts) {
    if (!/^'([^'\\]|\\.)*'$/.test(part) && !/^"([^"\\]|\\.)*"$/.test(part)) return null
    out += part.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/\\t/g, '\t')
  }
  return out
}

function flatten(files, file, entries, depth = 0) {
  const out = []
  if (depth > 6) return out
  for (const [key, value] of entries) {
    if (key === '...') {
      let resolved = null
      try { resolved = resolvePath(files, file, value) } catch (error) { problems.push(`spread ${value}: ${error.message}`); continue }
      if (!resolved || resolved.kind !== 'object') { problems.push(`unresolved spread ...${value} in ${file}`); continue }
      out.push(...flatten(files, resolved.file, resolved.entries, depth + 1))
      continue
    }
    if (Array.isArray(value)) { problems.push(`nested object for ${key} in ${file}`); continue }
    if (value === '[array]') continue
    if (typeof value === 'string' && value.startsWith('[expr]')) {
      const expr = value.slice(6)
      const concatenated = evalConcat(expr)
      if (concatenated !== null) { out.push([key, concatenated]); continue }
      if (/builtinCommandTokens\.en\./.test(expr)) continue
      let resolved = null
      try { resolved = resolvePath(files, file, expr) } catch (error) { problems.push(`${key}: ${error.message}`); continue }
      if (resolved && resolved.kind === 'string') { out.push([key, resolved.value]); continue }
      problems.push(`unresolved value ${key} = ${expr} in ${file}`)
      continue
    }
    out.push([key, value])
  }
  return out
}

const packages = fs.readdirSync(PKG_ROOT).filter((name) => !name.startsWith('.') && fs.existsSync(path.join(PKG_ROOT, name, 'src')))
for (const pkg of packages) {
  const files = walk(path.join(PKG_ROOT, pkg, 'src'))
  for (const file of files) {
    const text = read(file)
    const call = /\blocale\.register\(\s*/g
    let match
    while ((match = call.exec(text))) {
      let i = skipTrivia(text, match.index + match[0].length)
      let nsExpr = ''
      if (text[i] === "'" || text[i] === '"' || text[i] === '`') {
        const quote = text[i]; let j = i + 1; while (j < text.length && text[j] !== quote) j++
        nsExpr = text.slice(i, j + 1); i = j + 1
      } else {
        const id = /^[\w$.]+/.exec(text.slice(i)); nsExpr = id[0]; i += id[0].length
      }
      let ns = /^['"]/.test(nsExpr) ? nsExpr.slice(1, -1) : null
      if (!ns) { const resolved = resolvePath(files, file, nsExpr); ns = resolved?.kind === 'string' ? resolved.value : null }
      if (!ns) { problems.push(`namespace ${nsExpr} in ${file}`); continue }
      i = skipTrivia(text, i)
      if (text[i] !== ',') { problems.push(`no dictionary argument for ${ns}`); continue }
      i = skipTrivia(text, i + 1)
      let entries = null
      let dictFile = file
      if (text[i] === '{') entries = parseObject(text, i).entries
      else {
        const id = /^[\w$]+/.exec(text.slice(i))
        const resolved = id ? resolvePath(files, file, id[0]) : null
        if (!resolved || resolved.kind !== 'object') { problems.push(`dictionary ${id?.[0]} for ${ns}`); continue }
        entries = resolved.entries
        dictFile = resolved.file
      }
      const en = entries.find(([key]) => key === 'en')
      if (!en) { problems.push(`no en dictionary for ${ns}`); continue }
      let enEntries
      if (Array.isArray(en[1])) enEntries = en[1]
      else {
        const resolved = resolvePath(files, dictFile, en[1].slice(6))
        if (!resolved || resolved.kind !== 'object') { problems.push(`en ${en[1]} for ${ns}`); continue }
        enEntries = resolved.entries
        dictFile = resolved.file
      }
      const target = (result[ns] ??= {})
      for (const [key, value] of flatten(files, dictFile, enEntries)) {
        if (typeof value !== 'string') { problems.push(`non-string ${ns}.${key}`); continue }
        target[key] = value
      }
    }
  }
}

const inventory = {}
for (const ns of Object.keys(result).sort()) {
  inventory[ns] = {}
  for (const key of Object.keys(result[ns]).sort()) inventory[ns][key] = result[ns][key]
}
for (const [key, value] of [['token.goal', 'goal'], ['token.plan', 'plan'], ['token.feedback', 'feedback'], ['token.compact', 'compact'], ['token.permission', 'permission'], ['token.export', 'export']]) {
  inventory.command ??= {}
  inventory.command[key] ??= value
}

const committedPath = path.join(ROOT, 'data/en-inventory.json')
const committed = fs.existsSync(committedPath) ? JSON.parse(read(committedPath)) : {}
const added = []
const changed = []
const removed = []
for (const ns of Object.keys(inventory)) for (const key of Object.keys(inventory[ns])) {
  const before = committed[ns]?.[key]
  if (before === undefined) added.push(`${ns}/${key}`)
  else if (before !== inventory[ns][key]) changed.push(`${ns}/${key}`)
}
for (const ns of Object.keys(committed)) for (const key of Object.keys(committed[ns])) {
  if (inventory[ns]?.[key] === undefined) removed.push(`${ns}/${key}`)
}

const keys = Object.values(inventory).reduce((a, o) => a + Object.keys(o).length, 0)
console.log(JSON.stringify({ namespaces: Object.keys(inventory).length, keys, added: added.length, changed: changed.length, removed: removed.length, extractorProblems: problems.length }))
for (const [name, list] of [['added', added], ['changed', changed], ['removed', removed]]) {
  if (!list.length) continue
  console.log(name + ' (' + list.length + '):')
  for (const id of list.slice(0, 40)) console.log('  ' + id)
}
if (problems.length) for (const problem of problems.slice(0, 10)) console.log('problem: ' + problem)

if (problems.length) {
  console.error(`\n${problems.length} çıkarma sorunu var; envanter güvenilir değil, düzeltmeden --apply kullanma.`)
  process.exit(2)
}

if (apply) {
  let out = inventory
  if (merge) {
    out = {}
    for (const ns of new Set([...Object.keys(committed), ...Object.keys(inventory)])) {
      const mergedNs = { ...(committed[ns] ?? {}), ...(inventory[ns] ?? {}) }
      out[ns] = {}
      for (const k of Object.keys(mergedNs).sort()) out[ns][k] = mergedNs[k]
    }
    const sortedOut = {}
    for (const ns of Object.keys(out).sort()) sortedOut[ns] = out[ns]
    out = sortedOut
  }
  fs.writeFileSync(committedPath, JSON.stringify(out, null, 1) + '\n')
  console.log('data/en-inventory.json updated — translate the reported keys, then: node tools/build.mjs && node tools/audit.mjs')
}
process.exit(apply ? 0 : (added.length || changed.length || removed.length ? 1 : 0))
