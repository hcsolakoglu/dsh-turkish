// Maintenance helper for a new DSH release — cross-platform (no shell scripts):
//   node tools/update.mjs --dsh-root <installed @deepseek-ai/dsh>
// 1. extracts the new English inventory and reports added/changed/removed keys,
// 2. rebuilds client.js from the translation memory,
// 3. audits the result.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const run = (script, extra = []) => {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'tools', script), ...extra], { stdio: 'inherit' })
  return result.status ?? 1
}

const args = process.argv.slice(2)
const rootIndex = args.indexOf('--dsh-root')
const dshArgs = [
  ...(rootIndex !== -1 ? ['--dsh-root', args[rootIndex + 1]] : []),
  ...(args.includes('--apply') ? ['--apply'] : []),
  ...(args.includes('--merge') ? ['--merge'] : []),
]

console.log('1/3 extracting the English inventory…')
const extractStatus = run('extract.mjs', dshArgs)
if (extractStatus === 2) {
  console.error('\nÇıkarma başarısız: --dsh-root yolunu kontrol et veya yukarıdaki sorunları gider.')
  process.exit(2)
}
if (extractStatus === 1) {
  console.error('\nEnvanter ile sözlük arasında fark var: yeni/değişen anahtarları çevir, sonra tekrar çalıştır.')
  console.error('Envanteri en güncel DSH sürümüne göre çoklu sürüm birleşimiyle onaylamak için: node tools/extract.mjs --dsh-root <yol> --apply --merge')
  process.exit(1)
}

console.log('\n2/3 rebuilding the bundle…')
if (run('build.mjs') !== 0) process.exit(1)

console.log('\n3/3 auditing…')
const auditStatus = run('audit.mjs')
console.log('\nbitti. Değişiklikleri gözden geçir: git diff, sonra npm run verify && npm test')
process.exit(auditStatus)
