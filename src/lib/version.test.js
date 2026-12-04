import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

test('README shows the package version', () => {
  const { version } = JSON.parse(read('package.json'))
  assert.ok(read('README.md').includes(`Versi ${version}.`), version)
})
