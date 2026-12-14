// Opt-in patch for the two strings DSH renders before any plugin loads:
// "Loading plugins…" and "Failed to load plugins" live in DSH's own shell bundle, which the
// locale API cannot reach. A DSH upgrade restores the English originals.
//
//   node tools/shell-strings.mjs --dsh-root <installed @deepseek-ai/dsh> --check
//   node tools/shell-strings.mjs --dsh-root <installed @deepseek-ai/dsh> --apply
//   node tools/shell-strings.mjs --dsh-root <installed @deepseek-ai/dsh> --revert
import fs from 'node:fs'
import path from 'node:path'

const PAIRS = [
  ['"Loading plugins…"', '"Eklentiler yükleniyor…"'],
  ['"Failed to load plugins"', '"Eklentiler yüklenemedi"'],
]

const args = process.argv.slice(2)
const rootIndex = args.indexOf('--dsh-root')
const dshRoot = rootIndex !== -1 ? args[rootIndex + 1] : process.env.DSH_ROOT
const action = ['--check', '--apply', '--revert'].find((flag) => args.includes(flag))
if (!dshRoot || !action) {
  console.error('usage: node tools/shell-strings.mjs --dsh-root <installed @deepseek-ai/dsh> --check|--apply|--revert')
  process.exit(2)
}

const dist = path.join(dshRoot, 'node_modules/@deepseek-ai/dsh-web-frontend/dist/assets')
if (!fs.existsSync(dist)) {
  console.error('shell bundle not found:', dist)
  process.exit(action === '--check' ? 1 : 2)
}

const bundles = fs.readdirSync(dist).filter((name) => /^index-.*\.js$/.test(name)).map((name) => path.join(dist, name))

if (action === '--revert') {
  let restored = 0
  for (const file of bundles) {
    const backups = fs.readdirSync(path.dirname(file)).filter((name) => name.startsWith(path.basename(file) + '.bak-')).sort()
    if (!backups.length) continue
    const backup = path.join(path.dirname(file), backups.at(-1))
    fs.copyFileSync(backup, file)
    fs.unlinkSync(backup)
    restored++
    console.log('reverted:', path.basename(file))
  }
  console.log(restored ? `${restored} dosya geri alındı; sayfayı yenile` : 'geri alınacak yedek yok')
  process.exit(0)
}

let pending = 0
let patched = 0
for (const file of bundles) {
  const source = fs.readFileSync(file, 'utf8')
  const todo = PAIRS.filter(([from]) => source.includes(from))
  if (!todo.length) continue
  pending += todo.length
  if (action === '--check') { console.log('English kaldı:', path.basename(file), todo.map(([from]) => from).join(', ')); continue }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  fs.copyFileSync(file, `${file}.bak-${stamp}`)
  let next = source
  for (const [from, to] of todo) next = next.split(from).join(to)
  fs.writeFileSync(file, next)
  patched++
  console.log('patched:', path.basename(file))
}

if (action === '--check') {
  console.log(pending ? `\n${pending} metin hâlâ İngilizce` : 'açılış metinleri zaten Türkçe')
  process.exit(pending ? 1 : 0)
}
console.log(patched ? `${patched} dosya yamalandı; tarayıcıyı sert yenile (Ctrl+Shift+R)` : 'yamalanacak metin bulunamadı (DSH sürümü değişmiş olabilir)')
