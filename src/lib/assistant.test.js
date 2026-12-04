import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QUESTIONS, allowanceStatus, draftPocket, parseAmount, parseEntry, parsePeriod, reply, runCommand, validateAllowance } from './assistant.js'
import { CATEGORIES } from './transactions.js'

const now = new Date(2026, 11, 22, 12)
const row = (date, amount, category, type = 'expense') => ({ date, amount, category, type, note: '' })
const data = {
  categories: [...CATEGORIES, 'Kucing'],
  wallet: { total: 1_500_000, main: 1_000_000, pockets: [{ name: 'Liburan', balance: 500_000 }] },
  transactions: [
    row('2026-12-22', 20_000, 'Makan'),
    row('2026-12-21', 30_000, 'Transport'),
    row('2026-12-02', 100_000, 'Tagihan'),
    row('2026-11-10', 100_000, 'Makan'),
    row('2026-12-01', 5_000_000, 'Gaji', 'income'),
  ],
}
const said = (text) => reply(text, data, now).lines.join('\n').replace(/ /g, ' ')

test('parseAmount', () => {
  const cases = { '25000': 25000, 'Rp25.000': 25000, 'Rp 25.000,00': 25000, '25rb': 25000, '25 ribu': 25000, '25k': 25000, '1,5jt': 1500000, '1.5 juta': 1500000, '1.500rb': 1500000, '2 kopi 30000': 30000, '2 kopi 30rb': 30000 }
  for (const [text, amount] of Object.entries(cases)) assert.equal(parseAmount(text)?.amount, amount, text)
  for (const text of ['makan siang', 'beli 2 kopi', '25 kopi', '0rb', '']) assert.equal(parseAmount(text), null, text)
})

test('parseEntry', () => {
  assert.deepEqual(parseEntry('kemarin makan siang 25rb', CATEGORIES, now), { type: 'expense', amount: 25000, category: 'Makan', date: '2026-12-21', note: 'makan siang' })
  assert.deepEqual(parseEntry('gaji 5jt', CATEGORIES, now), { type: 'income', amount: 5000000, category: 'Gaji', date: '2026-12-22', note: 'gaji' })
  assert.equal(parseEntry('pasir kucing 40rb', data.categories, now).category, 'Kucing')
  assert.equal(parseEntry('sumbangan 10rb', CATEGORIES, now).category, 'Lainnya')
  assert.equal(parseEntry('kemarin bensin 20rb', CATEGORIES, new Date(2027, 0, 1)).date, '2026-12-31')
})

test('reply answers each question', () => {
  assert.match(said('Saldo'), /Saldo total: Rp 1\.500\.000[\s\S]*Liburan: Rp 500\.000/)
  assert.match(said('Pengeluaran hari ini'), /hari ini: Rp 20\.000/)
  assert.match(said('Pengeluaran bulan ini'), /bulan ini: Rp 150\.000/)
  assert.match(said('pengeluaran bulan lalu'), /bulan lalu: Rp 100\.000/)
  assert.match(said('pengeluaran bulan kemarin'), /bulan lalu: Rp 100.000/)
  assert.match(said('pengeluaran kemarin'), /kemarin: Rp 30.000/)
  assert.match(said('berapa untuk transport?'), /Transport bulan ini: Rp 30\.000/)
  assert.match(said('Paling boros'), /1\. Tagihan[\s\S]*2\. Transport[\s\S]*3\. Makan/)
  assert.match(said('Banding bulan lalu'), /Lebih boros Rp 50\.000 \(50%\)/)
  assert.match(said('Jatah harian'), /Rp 100\.000[\s\S]*10 hari/)
  for (const question of QUESTIONS) assert.doesNotMatch(said(question), /belum paham/, question)
})

const kos = (balance, spent, allowance, at = now) => {
  const wallet = { total: balance, main: 0, pockets: [{ id: 'saku', name: 'Uang saku', balance }] }
  const transactions = spent ? [{ ...row('2026-12-22', spent, 'Makan'), pocket_id: 'saku' }, row('2026-12-22', 999_000, 'Tagihan')] : []
  const lines = reply('jatah harian', { ...data, wallet, transactions, allowance: { pocket: 'saku', until: '2026-12-28', manual: null, ...allowance } }, at).lines
  return lines.join('\n').replace(/\u00a0/g, ' ')
}

test('automatic allowance shares the pocket over the period', () => {
  assert.match(kos(250_000, 0), /Jatah hari ini: Rp 35\.714 dari Uang saku[\s\S]*7 hari/)
  assert.match(kos(230_000, 20_000), /Rp 35\.714[\s\S]*Terpakai: Rp 20\.000\nSisa hari ini: Rp 15\.714/)
  assert.match(kos(230_000, 0, {}, new Date(2026, 11, 23)), /Rp 38\.333[\s\S]*6 hari/)
  assert.match(kos(200_000, 50_000), /Lewat Rp 14\.286/)
})

test('manual allowance projects the end of the period', () => {
  assert.match(kos(230_000, 20_000, { manual: 30_000 }), /Sisa hari ini: Rp 10\.000[\s\S]*akhir periode: Rp 40\.000/)
  assert.match(kos(250_000, 0, { manual: 100_000 }), /cukup penuh sampai 23 Des 2026/)
  assert.match(kos(5_000, 0, { manual: 30_000 }), /tidak cukup/)
})

test('an ended or orphaned allowance asks to be set again', () => {
  assert.match(kos(250_000, 0, { until: '2026-12-21' }), /sudah lewat/)
  assert.match(kos(250_000, 0, { pocket: 'hilang' }), /sudah lewat/)
})

test('allowanceStatus gives the figures for the Home card', () => {
  const wallet = { main: 0, pockets: [{ id: 'saku', name: 'Uang saku', balance: 230_000 }] }
  const transactions = [{ ...row('2026-12-22', 20_000, 'Makan'), pocket_id: 'saku' }]
  const allowance = { pocket: 'saku', until: '2026-12-28', manual: null }
  const { daily, spent, left, days } = allowanceStatus({ allowance, wallet, transactions }, now)
  assert.deepEqual([daily, spent, left, days], [35714, 20000, 15714, 7])
  assert.equal(allowanceStatus({ allowance: { ...allowance, until: '2026-12-21' }, wallet, transactions }, now), null)
})

test('draftPocket and validateAllowance', () => {
  const wallet = { main: 0, pockets: [{ id: 'saku', name: 'Uang saku', balance: 1 }] }
  const allowance = { pocket: 'saku', until: '2026-12-28', manual: null }
  assert.equal(draftPocket({ type: 'expense' }, allowance, wallet, now).pocket_id, 'saku')
  assert.equal(draftPocket({ type: 'income' }, allowance, wallet, now).pocket_id, undefined)
  assert.equal(draftPocket({ type: 'expense' }, null, wallet, now).pocket_id, undefined)
  assert.equal(validateAllowance(allowance, now), null)
  assert.ok(validateAllowance({ until: '2026-12-21', manual: null }, now))
  assert.ok(validateAllowance({ until: '2026-12-28', manual: 0 }, now))
  assert.ok(validateAllowance({ until: '', manual: null }, now))
})

test('parsePeriod', () => {
  const span = (text, at = now) => Object.values(parsePeriod(text, at)).slice(1).join(' ')
  assert.equal(span('pengeluaran'), '2026-12-01 2026-12-31')
  assert.equal(span('minggu ini'), '2026-12-21 2026-12-22')
  assert.equal(span('minggu lalu'), '2026-12-14 2026-12-20')
  assert.equal(span('minggu ini', new Date(2026, 11, 27)), '2026-12-21 2026-12-27')
  assert.equal(span('3 hari terakhir'), '2026-12-20 2026-12-22')
  assert.equal(span('bulan lalu', new Date(2027, 0, 5)), '2026-12-01 2026-12-31')
  assert.equal(span('oktober'), '2026-10-01 2026-10-31')
  assert.equal(span('oktober', new Date(2026, 8, 1)), '2025-10-01 2025-10-31')
  assert.equal(span('februari 2024'), '2024-02-01 2024-02-29')
  assert.equal(span('tanggal 3'), '2026-12-03 2026-12-03')
})

test('entry dates by day of month', () => {
  const entry = parseEntry('tanggal 3 bensin 20rb', CATEGORIES, now)
  assert.deepEqual([entry.date, entry.note], ['2026-12-03', 'bensin'])
  assert.equal(parseEntry('tgl 25 bensin 20rb', CATEGORIES, now).date, '2026-11-25')
  assert.equal(parseEntry('tgl 31 bensin 20rb', CATEGORIES, now).date, '2026-12-22')
  assert.equal(parseEntry('pengeluaran november 2026', CATEGORIES, now), null)
})

test('reply answers totals, largest, and targets', () => {
  assert.match(said('pengeluaran minggu ini'), /minggu ini: Rp 50\.000/)
  assert.match(said('makan november 2026'), /Makan november 2026: Rp 100\.000/)
  assert.match(said('pemasukan bulan ini'), /Pemasukan bulan ini: Rp 5\.000\.000/)
  assert.match(said('selisih bulan lalu'), /Selisih: minus Rp 100\.000/)
  assert.match(said('transaksi terbesar'), /1\. Rp 100\.000 Tagihan, 2 Des 2026/)
  assert.match(said('transaksi terbesar oktober'), /Tidak ada transaksi/)
  assert.match(said('target'), /Belum ada target/)
  const wallet = { ...data.wallet, targets: [{ name: 'Laptop', target: 1_000_000, balance: 250_000, deadline: '2027-03-01' }] }
  assert.match(reply('target', { ...data, wallet }, now).lines[0].replace(/\u00a0/g, ' '), /Laptop: 25%, kurang Rp 750\.000\. Perlu Rp 250\.000 per bulan/)
})

const talk = (...inputs) => {
  let context
  let result
  for (const input of inputs) {
    result = reply(input, data, now, context)
    context = result.context
  }
  return { ...result, text: result.lines.join('\n').replace(/\u00a0/g, ' ') }
}

test('follow-up questions keep what was not changed', () => {
  assert.match(talk('pengeluaran bulan lalu', 'kalau transport?').text, /Transport bulan lalu: Rp 0/)
  assert.match(talk('pengeluaran bulan lalu', 'kalau makan?').text, /Makan bulan lalu: Rp 100\.000/)
  assert.match(talk('pengeluaran makan bulan ini', 'kalau bulan lalu?').text, /Makan bulan lalu: Rp 100\.000/)
  assert.match(talk('pengeluaran bulan ini', 'kalau pemasukan?').text, /Pemasukan bulan ini: Rp 5\.000\.000/)
  assert.match(talk('selisih bulan ini', 'kalau bulan lalu?', 'terus minggu ini?').text, /Pemasukan minggu ini/)
  assert.match(talk('kalau transport?').text, /nominalnya/)
})

test('a missing amount can be typed next', () => {
  const done = talk('kemarin makan siang', '25rb').entry
  assert.deepEqual([done.amount, done.category, done.date, done.note], [25000, 'Makan', '2026-12-21', 'makan siang'])
  assert.equal(talk('makan siang', 'bensin 20rb').entry.category, 'Transport')
  assert.equal(talk('makan siang', 'saldo', '25rb').entry.category, 'Lainnya')
})

test('how-to questions', () => {
  assert.match(said('cara pasang PIN?'), /Kunci dengan PIN/)
  assert.match(said('gimana cara export pdf'), /Export PDF/)
  assert.match(said('cara pindah uang antar kantong'), /Pindahkan/)
})

const pocketsData = { ...data, wallet: { main: 100_000, pockets: [{ id: 'saku', name: 'Uang saku', balance: 50_000 }], targets: [{ name: 'Laptop' }] } }
const order = (text) => reply(text, pocketsData, now)

test('move commands wait for confirmation', () => {
  assert.deepEqual(order('pindahkan 50rb ke uang saku').command, { type: 'move', from: '', to: 'saku', amount: 50000 })
  assert.deepEqual(order('pindah Rp 20.000 dari Uang Saku').command, { type: 'move', from: 'saku', to: '', amount: 20000 })
  assert.deepEqual(order('pindahkan ke pribadi 10rb dari uang saku').command, { type: 'move', from: 'saku', to: '', amount: 10000 })
  for (const bad of ['pindahkan ke uang saku', 'pindahkan 50rb', 'pindahkan 50rb ke liburan', 'pindahkan 60rb dari uang saku', 'pindahkan 1rb ke pribadi']) {
    assert.equal(order(bad).command, undefined, bad)
    assert.equal(order(bad).entry, undefined, bad)
  }
})

test('create commands', () => {
  assert.deepEqual(order('buat kantong Kos 100rb').command, { type: 'create', name: 'Kos', amount: 100000 })
  assert.deepEqual(order('bikin kantong Bensin Motor').command, { type: 'create', name: 'Bensin Motor', amount: 0 })
  for (const bad of ['buat kantong', 'buat kantong uang saku', 'buat kantong laptop', 'buat kantong pribadi', 'buat kantong Kos 200rb']) {
    assert.equal(order(bad).command, undefined, bad)
  }
})

test('runCommand checks again before writing', async () => {
  const calls = []
  const actions = { movePocket: async (...a) => void calls.push(a), createPocket: async (...a) => void calls.push(a) }
  const move = { type: 'move', from: '', to: 'saku', amount: 50_000 }
  assert.equal(await runCommand(move, pocketsData.wallet, actions, now), undefined)
  assert.equal(await runCommand({ type: 'create', name: 'Kos', amount: 0 }, pocketsData.wallet, actions, now), undefined)
  assert.deepEqual(calls, [[null, 'saku', 50000], ['Kos', 0, '2026-12-22']])
  assert.ok(await runCommand(move, { main: 1, pockets: pocketsData.wallet.pockets }, actions, now))
  assert.ok(await runCommand(move, { main: 100_000, pockets: [] }, actions, now))
  assert.equal(calls.length, 2)
})

test('"buat apa" breaks spending down by what was asked before', () => {
  const rows = [
    { ...row('2026-12-22', 30_000, 'Makan'), note: 'siang' },
    ...Array.from({ length: 6 }, (_, i) => row('2026-12-21', 1_000 * (i + 1), 'Transport')),
    { ...row('2026-11-05', 70_000, 'Makan'), pocket_id: 'saku', note: 'lama' },
  ]
  const own = { ...data, transactions: rows, wallet: { main: 0, pockets: [{ id: 'saku', name: 'Uang saku', balance: 0 }] } }
  const ask = (...inputs) => {
    let result = {}
    for (const input of inputs) result = reply(input, own, now, result.context)
    return result.lines.join('\n').replace(/\u00A0/g, ' ')
  }
  const all = ask('buat apa?')
  assert.match(all, /Pengeluaran bulan ini: Rp 51\.000\nMakan: Rp 30\.000 \(59%\)\n- Rp 30\.000 siang/)
  assert.match(all, /dan 1 lainnya/)
  assert.doesNotMatch(all, /lama/)
  assert.match(ask('pengeluaran makan bulan lalu', 'buat apa?'), /Pengeluaran Makan bulan lalu: Rp 70\.000[\s\S]*lama/)
  assert.match(ask('uang saku buat apa bulan lalu'), /dari Uang saku bulan lalu: Rp 70.000/)
  assert.match(ask('buat apa', 'kalau bulan lalu?'), /- Rp 70.000 lama/)
  assert.match(ask('uang saku untuk apa'), /Tidak ada pengeluaran dari Uang saku bulan ini/)
  assert.ok(!QUESTIONS.some((q) => /buat apa/i.test(q)))
})

test('reply handles entries and unknown text', () => {
  assert.equal(reply('makan siang 25rb', data, now).entry.amount, 25000)
  assert.equal(reply('makan siang', data, now).entry, undefined)
  assert.match(said('makan siang'), /nominalnya/)
  assert.match(said('halo'), /belum paham/)
  assert.match(reply('jatah harian', { ...data, wallet: { main: -1 } }, now).lines[0], /tidak ada jatah/)
})
