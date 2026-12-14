import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ROOT, PACKAGE_NAME } from '../tools/build.mjs'

function loadModule() {
  let captured = null
  const window = { __ModuleLoader__: { load: (module) => { captured = module } } }
  new Function('window', fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8'))(window)
  return captured
}

function fakeCtx({ failLanguage = false } = {}) {
  const log = { languages: [], namespaces: new Map(), disposed: [] }
  const ctx = {
    effect(fn) { return fn() },
    locale: {
      addLanguage(input) {
        if (failLanguage) throw new Error('locale "tr" is already registered')
        log.languages.push(input)
        return () => log.disposed.push('language')
      },
      register(namespace, locale, dict) {
        if (log.namespaces.has(namespace)) throw new Error('namespace already has locale')
        log.namespaces.set(namespace, dict)
        return () => log.disposed.push(namespace)
      },
    },
  }
  return { ctx, log }
}

test('browser module identity matches the package name', () => {
  const module = loadModule()
  assert.equal(module.id, PACKAGE_NAME)
  const api = module.factory()
  assert.deepEqual(api.inject, ['locale'])
  assert.equal(typeof api.apply, 'function')
})

test('registers the language and every namespace', () => {
  const { ctx, log } = fakeCtx()
  loadModule().factory().apply(ctx)
  assert.deepEqual(log.languages, [{ id: 'tr', label: 'Türkçe', fallback: 'en' }])
  assert.equal(log.namespaces.size, 88)
  const strings = [...log.namespaces.values()].reduce((a, d) => a + Object.keys(d).length, 0)
  assert.equal(strings, 5384)
})

test('a conflicting language registration does not abort dictionary registration', () => {
  const { ctx, log } = fakeCtx({ failLanguage: true })
  const original = console.warn
  console.warn = () => {}
  try { loadModule().factory().apply(ctx) } finally { console.warn = original }
  assert.equal(log.languages.length, 0)
  assert.equal(log.namespaces.size, 88)
})

test('cleanup disposes registrations in reverse order', () => {
  const { ctx, log } = fakeCtx()
  const apply = loadModule().factory().apply
  const api = loadModule().factory()
  // apply returns nothing; call effect body manually through the fake to capture the disposer
  let disposer
  const capturingCtx = {
    effect(fn) { disposer = fn(); return () => {} },
    locale: ctx.locale,
  }
  api.apply(capturingCtx)
  assert.equal(typeof disposer, 'function')
  disposer()
  assert.equal(log.disposed.length, 89)
  assert.equal(log.disposed.at(-1), 'language')
  assert.ok(fs.existsSync(os.tmpdir()))
})
