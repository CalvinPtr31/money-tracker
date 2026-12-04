import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('settings header edits the profile through a labelled pencil icon', () => {
  const page = read('pages/Profile/Profile.jsx')
  assert.match(page, /to="\/profil\/ubah" className="edit-profile" aria-label="Ubah profil">\s*<Icon name="pencil" \/>/)
  assert.match(read('components/Icon.jsx'), /\bpencil:/)
})
