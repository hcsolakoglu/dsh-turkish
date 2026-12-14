// Shared TS-object-literal reader for the DSH locale dictionaries.
import fs from 'node:fs'

const read = (f) => fs.readFileSync(f, 'utf8')

export function skipTrivia(s, i) {
  for (;;) {
    while (i < s.length && /\s/.test(s[i])) i++
    if (s[i] === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; continue }
    if (s[i] === '/' && s[i + 1] === '*') { const end = s.indexOf('*/', i + 2); return end === -1 ? s.length : skipTrivia(s, end + 2) }
    return i
  }
}

export function parseString(s, i) {
  const q = s[i]
  let out = ''
  i++
  while (i < s.length) {
    const c = s[i]
    if (c === '\\') {
      const n = s[i + 1]
      const map = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' }
      if (n === 'u') {
        if (s[i + 2] === '{') { const end = s.indexOf('}', i + 3); out += String.fromCodePoint(parseInt(s.slice(i + 3, end), 16)); i = end + 1; continue }
        out += String.fromCharCode(parseInt(s.slice(i + 2, i + 6), 16)); i += 6; continue
      }
      if (n === 'x') { out += String.fromCharCode(parseInt(s.slice(i + 2, i + 4), 16)); i += 4; continue }
      if (n === '\n') { i += 2; continue }
      out += map[n] ?? n
      i += 2
      continue
    }
    if (c === q) return { value: out, end: i + 1 }
    if (q === '`' && c === '$' && s[i + 1] === '{') {
      let d = 1; let j = i + 2
      while (j < s.length && d > 0) { if (s[j] === '{') d++; else if (s[j] === '}') d--; j++ }
      out += s.slice(i, j); i = j; continue
    }
    out += c
    i++
  }
  throw new Error('unterminated string at ' + i)
}

/**
 * Parse an object literal. Entry values are a string, a nested entry array, or
 * '[expr]<source text>'. Spreads surface as ['...', '<path>'].
 */
export function parseObject(s, start) {
  let i = skipTrivia(s, start)
  if (s[i] !== '{') throw new Error('expected { at ' + i + ': ' + JSON.stringify(s.slice(i, i + 40)))
  i++
  const entries = []
  for (;;) {
    i = skipTrivia(s, i)
    if (s[i] === '}') return { entries, end: i + 1 }
    if (i >= s.length) throw new Error('unterminated object')
    if (s.startsWith('...', i)) {
      const m = /^\.\.\.\s*([\w$.]+)/.exec(s.slice(i))
      if (!m) throw new Error('bad spread at ' + i)
      entries.push(['...', m[1]])
      i += m[0].length
      i = skipTrivia(s, i)
      if (s[i] === ',') { i++; continue }
      if (s[i] === '}') return { entries, end: i + 1 }
      throw new Error('bad spread tail at ' + i)
    }
    let key
    if (s[i] === "'" || s[i] === '"' || s[i] === '`') { const r = parseString(s, i); key = r.value; i = r.end }
    else { const m = /^[\w$.]+/.exec(s.slice(i)); if (!m) throw new Error('bad key at ' + i + ': ' + JSON.stringify(s.slice(i, i + 30))); key = m[0]; i += key.length }
    i = skipTrivia(s, i)
    if (s[i] === ',' || s[i] === '}') { entries.push([key, '[expr]' + key]); if (s[i] === ',') i++; continue }
    if (s[i] !== ':') throw new Error('expected : after key ' + key + ' at ' + i)
    i = skipTrivia(s, i + 1)
    let value
    const start = i
    if (s[i] === '{') {
      const r = parseObject(s, i); value = r.entries; i = r.end
      const nx = skipTrivia(s, i)
      if (s[nx] !== ',' && s[nx] !== '}') { value = '[expr]' + s.slice(start, scanExpr(s, start)).trim(); i = scanExpr(s, start) }
    } else if (s[i] === '[') {
      let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '[') d++; else if (s[j] === ']') { d--; if (!d) { j++; break } } }
      const items = parseStringArray(s, i)
      value = items ?? '[array]'
      i = j
      // consume a chained .join('…') call, the array already joined
      if (s[i] === '.') {
        let d = 0, k = i
        for (; k < s.length; k++) {
          if (s[k] === '(') d++
          else if (s[k] === ')') { d--; if (!d) { k++; break } }
        }
        i = k
      }
    } else if (s[i] === "'" || s[i] === '"' || s[i] === '`') {
      const r = parseString(s, i)
      const nx = skipTrivia(s, r.end)
      if (s[nx] === ',' || s[nx] === '}') { value = r.value; i = r.end }
      else { const e = scanExpr(s, start); value = '[expr]' + s.slice(start, e).trim(); i = e }
    } else {
      const e = scanExpr(s, start); value = '[expr]' + s.slice(start, e).trim(); i = e
    }
    entries.push([key, value])
    i = skipTrivia(s, i)
    if (s[i] === ',') { i++; continue }
    if (s[i] === '}') return { entries, end: i + 1 }
    throw new Error('unexpected ' + JSON.stringify(s[i]) + ' at ' + i)
  }
}

/** Parse `[ 'a', 'b' ]` into a joined string; null when any item is not a plain string. */
function parseStringArray(s, start) {
  let i = start + 1
  const parts = []
  for (;;) {
    i = skipTrivia(s, i)
    if (s[i] === ']') return parts.join('\n\n')
    if (s[i] !== "'" && s[i] !== '"' && s[i] !== '`') return null
    const r = parseString(s, i)
    parts.push(r.value)
    i = skipTrivia(s, r.end)
    if (s[i] === ',') { i++; continue }
    if (s[i] === ']') return parts.join('\n\n')
    return null
  }
}

/** Scan an expression to the next top-level ',' or '}' (or ')' at depth 0). */
function scanExpr(s, i) {
  let d = 0
  for (; i < s.length; i++) {
    const c = s[i]
    if (c === "'" || c === '"' || c === '`') { i = parseString(s, i).end - 1; continue }
    if (c === '(' || c === '[' || c === '{') d++
    else if (c === ')' || c === ']' || c === '}') { if (d === 0) return i; d-- }
    else if (c === ',' && d === 0) return i
  }
  return i
}

/** Index of the `{` opening a `const|let|var name = {` object, or -1. */
export function findDeclObject(text, name) {
  const re = new RegExp(`(?:export\\s+)?(?:const|let|var)\\s+${name.replace(/[$.]/g, '\\$&')}\\b`, 'g')
  const m = re.exec(text)
  if (!m) return -1
  let i = m.index + m[0].length
  let depth = 0
  for (; i < text.length; i++) {
    const c = text[i]
    if (c === '<') depth++
    else if (c === '>') depth--
    else if (c === '=' && depth <= 0) { i++; break }
  }
  const j = skipTrivia(text, i)
  return text[j] === '{' ? j : -1
}

export function resolveModule(fromFile, spec, files) {
  if (!spec.startsWith('.')) return null
  const dir = fromFile.slice(0, fromFile.lastIndexOf('/'))
  const parts = (dir + '/' + spec).split('/')
  const out = []
  for (const p of parts) {
    if (p === '.' || p === '') continue
    if (p === '..') out.pop()
    else out.push(p)
  }
  const base = '/' + out.join('/')
  for (const c of [base, base + '.ts', base + '.tsx', `${base}/index.ts`, `${base}/index.tsx`]) if (files.includes(c)) return c
  return null
}

/** Find a string-valued const declaration (`const X = '…'`). */
export function findStringConst(text, name) {
  const re = new RegExp(`(?:export\\s+)?const\\s+${name}\\s*(?::\\s*string\\s*)?=\\s*(['"])((?:\\\\.|(?!\\1).)*)\\1`)
  const m = re.exec(text)
  if (!m) return null
  return m[2].replace(/\\(['"\\])/g, '$1').replace(/\\n/g, '\n').replace(/\\t/g, '\t')
}

const importsOf = (text) => {
  const list = []
  const re = /import\s+(?:type\s+)?(?:\*\s+as\s+([\w$]+)|\{([^}]*)\})\s+from\s+['"]([^'"]+)['"]/g
  let m
  while ((m = re.exec(text))) {
    if (m[1]) list.push({ kind: 'namespace', name: m[1], spec: m[3] })
    else for (const part of m[2].split(',')) {
      const bits = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)
      if (!bits[0]) continue
      list.push({ kind: 'named', orig: bits[0].trim(), alias: (bits[1] || bits[0]).trim(), spec: m[3] })
    }
  }
  return list
}

/**
 * Resolve an expression to { kind: 'string', value } or { kind: 'object', entries, file }.
 * Handles consts, named imports (including re-export hops), namespace imports, and member paths.
 */
export function resolvePath(files, file, expr, seen = new Set()) {
  const segs = expr.split('.')
  const first = segs[0]
  const text = files.includes(file) ? read(file) : null
  if (!text) return null

  // local const, string or object
  const at = findDeclObject(text, first)
  if (at !== -1) return descend(files, file, parseObject(text, at).entries, segs.slice(1), seen)
  const strConst = findStringConst(text, first)
  if (strConst !== null) return segs.length === 1 ? { kind: 'string', value: strConst } : null

  const imp = importsOf(text).find(x => (x.kind === 'namespace' ? x.name : x.alias) === first)
  if (imp) {
    const target = resolveModule(file, imp.spec, files)
    if (!target || seen.has(target + '#' + expr)) return null
    seen.add(target + '#' + expr)
    if (imp.kind === 'namespace') {
      if (segs.length < 2) return null
      return resolveExported(files, target, segs[1], segs.slice(2), seen)
    }
    return resolveExported(files, target, imp.orig, segs.slice(1), seen)
  }
  return null
}

function resolveExported(files, file, name, rest, seen) {
  const p = resolvePath(files, file, [name, ...rest].join('.'), seen)
  if (p) return p
  // re-export: export { name } from './x' / export * from './x'
  const text = read(file)
  const re = /export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]|export\s*\*\s*from\s*['"]([^'"]+)['"]/g
  let m
  while ((m = re.exec(text))) {
    const spec = m[2] || m[3]
    const target = resolveModule(file, spec, files)
    if (!target || seen.has(target + '#' + name)) continue
    if (m[1]) {
      const hit = m[1].split(',').map(x => x.trim().split(/\s+as\s+/)).find(([o, a]) => (a || o).trim() === name)
      if (!hit) continue
      seen.add(target + '#' + hit[0].trim())
      return resolveExported(files, target, hit[0].trim(), rest, seen)
    }
    seen.add(target + '#' + name)
    const r = resolveExported(files, target, name, rest, seen)
    if (r) return r
  }
  return null
}

function descend(files, file, entries, segs, seen) {
  if (segs.length === 0) return { kind: 'object', entries, file }
  const entry = entries.find(([k]) => k === segs[0])
  if (!entry) return null
  const v = entry[1]
  if (Array.isArray(v)) return descend(files, file, v, segs.slice(1), seen)
  if (typeof v === 'string' && v.startsWith('[expr]')) return resolvePath(files, file, v.slice(6), seen)
  if (typeof v === 'string' && segs.length === 1) return { kind: 'string', value: v }
  return null
}
