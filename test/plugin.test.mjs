import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, PACKAGE_NAME } from '../tools/build.mjs'

const CLIENT_SOURCE = fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8')

function loadModule(boot = undefined) {
  let captured = null
  const window = { __ModuleLoader__: { load: (module) => { captured = module } } }
  if (boot !== undefined) window.__DSH_BOOT__ = boot
  new Function('window', CLIENT_SOURCE)(window)
  return { module: captured, window }
}

function fakeCtx({ failLanguage = false, noAddLanguage = false, noEffect = false } = {}) {
  const log = { languages: [], namespaces: new Map(), disposed: [] }
  const locale = {
    register(namespace, lang, dict) {
      if (log.namespaces.has(namespace)) throw new Error('namespace already has locale')
      log.namespaces.set(namespace, dict)
      return () => log.disposed.push(namespace)
    },
  }
  if (!noAddLanguage) {
    locale.addLanguage = (input) => {
      if (failLanguage) throw new Error('locale "tr" is already registered')
      log.languages.push(input)
      return () => log.disposed.push('language')
    }
  }
  const ctx = { locale }
  if (!noEffect) ctx.effect = (fn) => fn()
  return { ctx, log }
}

test('browser module identity matches the package name', () => {
  const { module } = loadModule()
  assert.equal(module.id, PACKAGE_NAME)
  const api = module.factory()
  assert.deepEqual(api.inject, ['locale'])
  assert.equal(typeof api.apply, 'function')
})

test('registers the language and every namespace on default / DSH 0.4+', () => {
  const { module } = loadModule({ rev: 'r', release: { version: '0.4.0-rc.1' } })
  const { ctx, log } = fakeCtx()
  module.factory().apply(ctx)
  assert.deepEqual(log.languages, [{ id: 'tr', label: 'Türkçe', fallback: 'en' }])
  assert.equal(log.namespaces.size, 99)
  const strings = [...log.namespaces.values()].reduce((a, d) => a + Object.keys(d).length, 0)
  assert.equal(strings, 6145)
  // 0.4 base uses placeholder-free strings where 0.4 dropped {count} / {reason}
  assert.equal(log.namespaces.get('connectors')['import.confirm'], 'İçe aktar')
  assert.equal(log.namespaces.get('pluginManager')['failedDisable'], 'Devre dışı bırakılamadı')
  assert.equal(log.namespaces.get('codeViewer')['find'], 'Bul')
  assert.equal(log.namespaces.get('worktreeUi')['worktree.label'], 'Yeni worktree')
})

test('applies DSH 0.3 compatibility overlay when running on 0.3.x and 0.2.3-alpha.*', () => {
  for (const version of ['0.3.0-rc.5', '0.2.3-alpha.4']) {
    const { module } = loadModule({ rev: 'r', release: { version } })
    const { ctx, log } = fakeCtx()
    module.factory().apply(ctx)
    assert.equal(log.namespaces.get('connectors')['import.confirm'], '{count} öğeyi içe aktar')
    assert.equal(log.namespaces.get('pluginManager')['failedDisable'], 'Devre dışı bırakılamadı: {reason}')
    assert.equal(log.namespaces.get('forgePanel')['review.published'], '{forge} üzerinde yayımlandı')
    assert.ok(!log.namespaces.get('forgePanel')['signin.unavailable'].includes('{message}'))
  }
})

test('applies DSH 0.2.2 compatibility overlay when running on 0.2.2.x', () => {
  const { module } = loadModule({ rev: 'r', release: { version: '0.2.2-rc.5' } })
  const { ctx, log } = fakeCtx()
  module.factory().apply(ctx)
  assert.equal(log.namespaces.get('forgePanel')['review.published'], "GitHub'da yayımlandı")
  assert.equal(log.namespaces.get('forgePanel')['review.stale'], "PR'da yeni commit'ler var. Yenileyin ve yorum satırlarını yeniden seçin.")
  assert.equal(log.namespaces.get('forgePanel')['thread.loadFailed'], 'GitHub ileti dizileri okunamadı: {message}')
  assert.equal(log.namespaces.get('settings.webSearch')['baseUrlHint'], 'API önekini dahil edin. Resmi adresi kullanmak için boş bırakın. Sağlayıcı {path} ekler.')
})

test('applies DSH 0.2.1 compatibility overlay when running on 0.2.1.x', () => {
  const { module } = loadModule({ rev: 'r', release: { version: '0.2.1-rc.5' } })
  const { ctx, log } = fakeCtx()
  module.factory().apply(ctx)
  assert.equal(log.namespaces.get('schedule.catalog')['frequency.cron'], 'Cron {expression} ({timeZone})')
  assert.equal(log.namespaces.get('settings.webSearch')['baseUrlHint'], 'API önekini ekleyin, örneğin https://api.deepseek.com/anthropic/v1. Sağlayıcı /messages ekler. Varsayılanı geri yüklemek için boş bırakın.')
  assert.equal(log.namespaces.get('chat')['message.turnProcess.took'], 'Tamamlanma süresi: ')
})

test('applies DSH 0.2.0 overlay both with explicit version and legacy __DSH_BOOT__ without release', () => {
  for (const boot of [{ rev: 'legacy-020', entries: [] }, { rev: 'r', release: { version: '0.2.0-rc.1' } }]) {
    const { module } = loadModule(boot)
    const { ctx, log } = fakeCtx()
    module.factory().apply(ctx)
    assert.equal(log.namespaces.get('chat')['message.turnProcess.took'], '{duration} sürdü')
    assert.ok(log.namespaces.get('pluginManager')['reasonIncompatibleVersion'].includes('{peers}'))
    assert.equal(log.namespaces.get('pluginManager')['installDoneRestart'], 'Kuruldu; bir sonraki başlatmada yüklenir.')
  }
})

test('future 0.5+, empty __DSH_BOOT__, and isolated realms without __DSH_BOOT__ safely use latest base dictionaries', () => {
  for (const boot of [undefined, {}, { rev: 'r', release: { version: '0.5.0-alpha.1' } }, { rev: 'r', release: { version: '1.0.0' } }]) {
    const { module } = loadModule(boot)
    const { ctx, log } = fakeCtx()
    module.factory().apply(ctx)
    assert.equal(log.namespaces.size, 99)
    assert.equal(log.namespaces.get('connectors')['import.confirm'], 'İçe aktar')
    assert.equal(log.namespaces.get('pluginManager')['failedDisable'], 'Devre dışı bırakılamadı')
  }
})

test('applying overlays does not mutate base dictionaries across repeated activations', () => {
  const { module, window } = loadModule({ rev: 'r', release: { version: '0.2.0-rc.1' } })
  const api = module.factory()
  const first = fakeCtx()
  api.apply(first.ctx)
  assert.equal(first.log.namespaces.get('chat')['message.turnProcess.took'], '{duration} sürdü')

  window.__DSH_BOOT__ = { rev: 'r', release: { version: '0.4.0-rc.1' } }
  const second = fakeCtx()
  api.apply(second.ctx)
  assert.equal(second.log.namespaces.get('chat')['message.turnProcess.took'], 'Tamamlanma süresi: ')
  assert.equal(second.log.namespaces.get('connectors')['import.confirm'], 'İçe aktar')
})

test('a conflicting language registration does not abort dictionary registration', () => {
  const { module } = loadModule({ rev: 'r', release: { version: '0.4.0-rc.1' } })
  const { ctx, log } = fakeCtx({ failLanguage: true })
  const original = console.warn
  console.warn = () => {}
  try { module.factory().apply(ctx) } finally { console.warn = original }
  assert.equal(log.languages.length, 0)
  assert.equal(log.namespaces.size, 99)
})

test('defensively handles missing ctx.locale, missing addLanguage, or missing ctx.effect', () => {
  const { module } = loadModule({ rev: 'r', release: { version: '0.4.0-rc.1' } })
  const api = module.factory()
  assert.doesNotThrow(() => api.apply(null))
  assert.doesNotThrow(() => api.apply({}))

  const minimal = fakeCtx({ noAddLanguage: true, noEffect: true })
  api.apply(minimal.ctx)
  assert.equal(minimal.log.languages.length, 0)
  assert.equal(minimal.log.namespaces.size, 99)
})

test('cleanup disposes registrations in reverse order and is idempotent', () => {
  const { module } = loadModule({ rev: 'r', release: { version: '0.4.0-rc.1' } })
  const { ctx, log } = fakeCtx()
  const api = module.factory()
  let disposer
  const capturingCtx = {
    effect(fn) { disposer = fn(); return () => {} },
    locale: ctx.locale,
  }
  api.apply(capturingCtx)
  assert.equal(typeof disposer, 'function')
  // Mutating a registered dict must not corrupt the module's internal base copy
  log.namespaces.get('connectors')['import.confirm'] = 'MUTATED'
  disposer()
  disposer() // second call must be a no-op
  assert.equal(log.disposed.length, 100)
  assert.equal(log.disposed.at(-1), 'language')
  const second = fakeCtx()
  api.apply(second.ctx)
  assert.equal(second.log.namespaces.get('connectors')['import.confirm'], 'İçe aktar')
})
