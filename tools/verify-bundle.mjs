// Release gate: the committed client.js must be exactly what the template renders from the data,
// and the manifest, loader patch and browser module must agree on one package identity.
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, PACKAGE_NAME, LANGUAGE_ID, loadInputs, resolveAll, render } from './build.mjs'

const problems = []
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const json = (rel) => JSON.parse(read(rel))

const pkg = json('package.json')
if (pkg.name !== PACKAGE_NAME) problems.push(`package.json name ${pkg.name} ≠ ${PACKAGE_NAME}`)
if (pkg.license !== 'MIT') problems.push('license must be MIT')
if (!pkg.engines?.dsh) problems.push('engines.dsh is missing')
if (!/^\^0\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(pkg.engines?.dsh ?? '')) problems.push(`engines.dsh looks wrong: ${pkg.engines?.dsh}`)
if (pkg.exports?.['./client'] !== './client.js') problems.push('exports["./client"] must be ./client.js')
if (pkg.dsh?.bundle?.patch !== './cordis.patch.yml') problems.push('dsh.bundle.patch must be ./cordis.patch.yml')
if (pkg.dsh?.client?.platform !== 'web') problems.push('dsh.client.platform must be web')
if (!Array.isArray(pkg.files) || !pkg.files.includes('client.js')) problems.push('files must ship client.js')
if (pkg.scripts?.prepare || pkg.scripts?.postinstall) problems.push('no lifecycle scripts allowed')

const patch = read('cordis.patch.yml')
const patchShape = /^- insert:\s*\n\s*- id: ['"]?([\w-]+)['"]?\s*\n\s*name: ['"]?([\w@/.-]+)['"]?\s*$/m
const patchMatch = patchShape.exec(patch.trim() + '\n')
if (!patchMatch) problems.push('cordis.patch.yml must be exactly one insert row with id and name')
else if (patchMatch[1] !== PACKAGE_NAME || patchMatch[2] !== PACKAGE_NAME) problems.push(`cordis.patch.yml must insert ${PACKAGE_NAME} with a matching name`)

const client = read('client.js')
const { resolved } = resolveAll(loadInputs())
const sorted = {}
for (const ns of Object.keys(resolved).sort()) {
  const keys = resolved[ns]
  if (!Object.keys(keys).length) continue
  sorted[ns] = {}
  for (const key of Object.keys(keys).sort()) sorted[ns][key] = keys[key]
}
if (client !== render(sorted)) problems.push('client.js differs from a fresh template render — run `node tools/build.mjs`')
if (!client.includes(`id: '${PACKAGE_NAME}'`)) problems.push('loader id does not match the package name')
if (!client.includes(`id: '${LANGUAGE_ID}'`)) problems.push('language id missing')
// Scan the template with an empty dictionary: scanning the data blob would match ordinary
// translated words ("Document", "git fetch") and produce false positives.
const codeOnly = render({})
if (/fetch\s*\(|XMLHttpRequest|eval\s*\(|new Function|localStorage|sessionStorage|document\.|indexedDB/.test(codeOnly)) {
  problems.push('the client template contains a forbidden runtime API')
}

for (const file of ['locale/en.json', 'locale/tr.json']) {
  const meta = json(file)
  if (!meta?.meta?.title || !meta?.meta?.description) problems.push(`${file} needs meta.title and meta.description`)
}
for (const file of ['index.js', 'icon.svg', 'LICENSE', 'README.md', 'data/en-inventory.json', 'data/translation-memory.json', 'data/overrides.json']) {
  if (!fs.existsSync(path.join(ROOT, file))) problems.push(`missing ${file}`)
}

if (problems.length) {
  console.error('verify failed:')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}
console.log('verify ok — identity, manifest, patch and bundle are consistent')
