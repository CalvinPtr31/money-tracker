// A rule-based helper, not AI: fixed question patterns answered from the data already in the app.
import { targetProgress, validateAmount, validateMove } from './pockets.js'
import { expenseByCategory, filterTransactions, formatDate, formatRupiah, percentChange, summarize, today } from './transactions.js'

export const QUESTIONS = ['Saldo', 'Jatah harian', 'Pengeluaran hari ini', 'Pengeluaran minggu ini', 'Pengeluaran bulan ini', 'Pemasukan bulan ini', 'Selisih bulan ini', 'Paling boros', 'Transaksi terbesar', 'Banding bulan lalu', 'Target']

const AMOUNT = /(\d+(?:[.,]\d+)*)\s*(?:(rb|ribu|k|jt|juta)(?![a-z]))?/gi
const SCALE = { rb: 1000, ribu: 1000, k: 1000, jt: 1_000_000, juta: 1_000_000 }
const THOUSANDS = /^\d{1,3}(\.\d{3})+(,00)?$/

function toAmount(digits, suffix) {
  const plain = THOUSANDS.test(digits) ? digits.replace(/\./g, '').replace(/,00$/, '') : digits
  if (suffix) return Math.round(Number(plain.replace(',', '.')) * SCALE[suffix.toLowerCase()])
  return /^\d+$/.test(plain) ? Number(plain) : NaN
}

// The amount written in a sentence, with the matched text. A number with rb/jt wins;
// otherwise the largest one from 100 up, so "2 kopi 30000" reads 30000.
export function parseAmount(text) {
  const found = [...text.matchAll(AMOUNT)]
    .map((m) => ({ text: m[0], suffix: m[2], amount: toAmount(m[1], m[2]) }))
    .filter((m) => Number.isSafeInteger(m.amount) && (m.suffix ? m.amount > 0 : m.amount >= 100))
  return found.find((m) => m.suffix) ?? found.sort((a, b) => b.amount - a.amount)[0] ?? null
}

const KEYWORDS = {
  Makan: /\b(makan|minum|sarapan|kopi|jajan|nasi|bakso|mie|ayam)\b/,
  Transport: /\b(transport|bensin|ojek|gojek|grab|parkir|tol|angkot|bus|kereta)\b/,
  Belanja: /\b(belanja|beli|baju|sepatu|sabun)\b/,
  Tagihan: /\b(tagihan|listrik|air|internet|wifi|pulsa|kuota|kos|sewa|cicilan)\b/,
  Gaji: /\b(gaji|gajian)\b/,
}

const words = (text) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `

// A category named in the sentence (own categories included), else one guessed from keywords.
function findCategory(text, categories) {
  const haystack = words(text)
  const named = categories.find((c) => c !== 'Lainnya' && haystack.includes(words(c)))
  return named ?? Object.keys(KEYWORDS).find((c) => categories.includes(c) && KEYWORDS[c].test(haystack)) ?? null
}

const daysAgo = (now, days) => today(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days))

const MONTHS = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember']
const MONTH = new RegExp(`\\b(${MONTHS.join('|')})\\b(?:\\s+(20\\d\\d))?`, 'i')
const DAY_OF_MONTH = /\b(?:tanggal|tgl)\s*(\d{1,2})\b/i

// "tanggal 3" is the latest 3rd that is not in the future. null if that month has no such day.
function dayOfMonth(day, now) {
  const date = new Date(now.getFullYear(), now.getMonth() - (day > now.getDate() ? 1 : 0), day)
  return date.getDate() === day ? today(date) : null
}

// The period a question asks about, as inclusive dates. This month unless the text says otherwise.
export function parsePeriod(text, now = new Date()) {
  const year = now.getFullYear()
  const month = now.getMonth()
  const range = (label, from, to = from) => ({ label, from, to })
  const wholeMonth = (label, y, m) => range(label, today(new Date(y, m, 1)), today(new Date(y, m + 1, 0)))
  const lastDays = Number(text.match(/\b(\d{1,3}) hari (terakhir|lalu)/)?.[1])
  if (lastDays) return range(`${lastDays} hari terakhir`, daysAgo(now, lastDays - 1), daysAgo(now, 0))
  const monday = (now.getDay() + 6) % 7
  if (/minggu (lalu|kemarin)/.test(text)) return range('minggu lalu', daysAgo(now, monday + 7), daysAgo(now, monday + 1))
  if (/minggu ini/.test(text)) return range('minggu ini', daysAgo(now, monday), daysAgo(now, 0))
  if (/bulan (lalu|kemarin)/.test(text)) return wholeMonth('bulan lalu', year, month - 1)
  const named = text.match(MONTH)
  if (named) {
    const index = MONTHS.indexOf(named[1].toLowerCase())
    // A month without a year means its latest occurrence.
    const y = named[2] ? Number(named[2]) : year - (index > month ? 1 : 0)
    return wholeMonth(`${MONTHS[index]} ${y}`, y, index)
  }
  const day = Number(text.match(DAY_OF_MONTH)?.[1])
  const date = day && dayOfMonth(day, now)
  if (date) return range(formatDate(date), date)
  if (/hari ini/.test(text)) return range('hari ini', daysAgo(now, 0))
  if (/kemarin/.test(text)) return range('kemarin', daysAgo(now, 1))
  return wholeMonth('bulan ini', year, month)
}

const within = (transactions, { from, to }) => transactions.filter((t) => t.date >= from && t.date <= to)

// A transaction draft from a sentence such as "kemarin makan siang 25rb", or null without an amount.
export function parseEntry(text, categories, now = new Date()) {
  // The year in "oktober 2026" is not money.
  const money = parseAmount(text.replace(MONTH, ' '))
  if (!money) return null
  const income = /\b(gaji|gajian|terima|dapat|bonus|pemasukan)\b/i.test(text)
  const category = findCategory(text, categories) ?? 'Lainnya'
  const day = Number(text.match(DAY_OF_MONTH)?.[1])
  const dated = day ? dayOfMonth(day, now) : null
  const note = text
    .replace(dated ? DAY_OF_MONTH : '', ' ')
    .replace(money.text, ' ')
    .replace(/\b(kemarin|hari ini|rp)\b\.?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return {
    type: income ? 'income' : 'expense',
    amount: money.amount,
    category,
    date: dated ?? daysAgo(now, /\bkemarin\b/i.test(text) ? 1 : 0),
    note: note.slice(0, 200),
  }
}

function balanceReply({ wallet }) {
  return [
    `Saldo total: ${formatRupiah(wallet.total)}`,
    `Pribadi: ${formatRupiah(wallet.main)}`,
    ...wallet.pockets.map((p) => `${p.name}: ${formatRupiah(p.balance)}`),
  ]
}

const monthsBack = (now, count) => today(new Date(now.getFullYear(), now.getMonth() - count, 1)).slice(0, 7)

function totalReply({ kind, category, period }, { transactions }) {
  const total = summarize(filterTransactions(within(transactions, period), { category: category ?? '' }))[kind]
  return [`${kind === 'income' ? 'Pemasukan' : 'Pengeluaran'} ${category ? `${category} ` : ''}${period.label}: ${formatRupiah(total)}`]
}

function differenceReply({ period }, { transactions }) {
  const { income, expense, balance } = summarize(within(transactions, period))
  return [
    `Pemasukan ${period.label}: ${formatRupiah(income)}`,
    `Pengeluaran: ${formatRupiah(expense)}`,
    `Selisih: ${balance < 0 ? 'minus ' : ''}${formatRupiah(Math.abs(balance))}`,
  ]
}

function largestReply({ type, category, period }, { transactions }) {
  const top = filterTransactions(within(transactions, period), { type, category: category ?? '' })
    .toSorted((x, y) => y.amount - x.amount)
    .slice(0, 3)
  if (!top.length) return [`Tidak ada transaksi ${period.label}.`]
  return [
    `Transaksi terbesar ${period.label}:`,
    ...top.map((t, i) => `${i + 1}. ${formatRupiah(t.amount)} ${t.category}${t.note ? ` (${t.note})` : ''}, ${formatDate(t.date)}`),
  ]
}

function targetReply({ wallet }, now) {
  if (!wallet.targets?.length) return ['Belum ada target. Buat di menu Target.']
  return wallet.targets.map((t) => {
    const { percent, remaining, reached, overdue, perMonth } = targetProgress(t, t.balance, today(now))
    if (reached) return `${t.name}: 100%, sudah tercapai.`
    const plan = overdue ? ' Tenggatnya sudah lewat.' : perMonth ? ` Perlu ${formatRupiah(perMonth)} per bulan.` : ''
    return `${t.name}: ${percent}%, kurang ${formatRupiah(remaining)}.${plan}`
  })
}

function topReply({ transactions }, now) {
  const top = expenseByCategory(filterTransactions(transactions, { month: monthsBack(now, 0) })).slice(0, 3)
  if (!top.length) return ['Belum ada pengeluaran bulan ini.']
  return ['Paling boros bulan ini:', ...top.map((c, i) => `${i + 1}. ${c.category}: ${formatRupiah(c.amount)}`)]
}

function compareReply({ transactions }, now) {
  const [current, previous] = [0, 1].map((n) => summarize(filterTransactions(transactions, { month: monthsBack(now, n) })).expense)
  const change = percentChange(current, previous)
  const lines = [`Bulan ini (belum selesai): ${formatRupiah(current)}`, `Bulan lalu: ${formatRupiah(previous)}`]
  if (change === null) return [...lines, 'Bulan lalu belum ada pengeluaran untuk dibandingkan.']
  const difference = formatRupiah(Math.abs(current - previous))
  const percent = Math.abs(change).toLocaleString('id-ID', { maximumFractionDigits: 1 })
  return [...lines, `${current > previous ? 'Lebih boros' : 'Lebih hemat'} ${difference} (${percent}%).`]
}

// An allowance is { pocket: id or null for Pribadi, until: YYYY-MM-DD, manual: amount per day or null }.
export function validateAllowance({ until, manual }, now = new Date()) {
  if (!until || until < today(now)) return 'Tanggal akhir wajib diisi dan tidak boleh sudah lewat.'
  if (manual !== null && (!Number.isSafeInteger(manual) || manual <= 0)) return 'Jatah harus bilangan bulat lebih dari 0, atau kosong.'
  return null
}

// The pocket an allowance draws from, or null once it has ended or its pocket is gone.
function allowancePocket(allowance, wallet, now) {
  if (!allowance || !(allowance.until >= today(now))) return null
  if (!allowance.pocket) return { id: null, name: 'Pribadi', balance: wallet.main }
  return wallet.pockets.find((p) => p.id === allowance.pocket) ?? null
}

// New expenses typed in the assistant start on the allowance pocket.
export function draftPocket(entry, allowance, wallet, now = new Date()) {
  const pocket = entry.type === 'expense' && allowancePocket(allowance, wallet, now)
  return pocket ? { ...entry, pocket_id: pocket.id } : entry
}

const utcDay = (date) => Date.parse(`${date}T00:00Z`) / 86_400_000

// Today's figures for a set allowance, or null once it has ended or its pocket is gone.
export function allowanceStatus({ allowance, wallet, transactions }, now = new Date()) {
  const pocket = allowancePocket(allowance, wallet, now)
  if (!pocket) return null
  const date = today(now)
  const days = utcDay(allowance.until) - utcDay(date) + 1
  // shortcut: counts every expense dated today, even one a same-day "Atur saldo" already covers.
  const { expense: spent } = summarize(
    transactions.filter((t) => t.date === date && (t.pocket_id ?? null) === pocket.id),
  )
  // Automatic: share what the pocket held this morning, so today's figure stays put while spending.
  const daily = allowance.manual ?? Math.floor(Math.max(0, pocket.balance + spent) / days)
  return { pocket, days, spent, daily, left: daily - spent }
}

function customAllowance(data, now) {
  const status = allowanceStatus(data, now)
  if (!status) return ['Periode jatah sudah lewat atau kantongnya sudah tidak ada. Tekan "Atur jatah harian".']
  const { pocket, days, spent, daily, left } = status
  const { allowance } = data
  const lines = [
    `Jatah hari ini: ${formatRupiah(daily)} dari ${pocket.name}`,
    `Terpakai: ${formatRupiah(spent)}`,
    left < 0 ? `Lewat ${formatRupiah(-left)}` : `Sisa hari ini: ${formatRupiah(left)}`,
    `Isi ${pocket.name}: ${formatRupiah(pocket.balance)} untuk ${days} hari, sampai ${formatDate(allowance.until)}.`,
  ]
  if (!allowance.manual) return lines
  const afterToday = pocket.balance - Math.max(0, left)
  const end = afterToday - daily * (days - 1)
  if (end >= 0) return [...lines, `Perkiraan sisa di akhir periode: ${formatRupiah(end)}`]
  if (afterToday < 0) return [...lines, 'Peringatan: uangnya tidak cukup untuk sisa jatah hari ini.']
  const last = daysAgo(now, -Math.floor(afterToday / daily))
  return [...lines, `Peringatan: dengan jatah ini uang hanya cukup penuh sampai ${formatDate(last)}.`]
}

function allowanceReply(data, now) {
  if (data.allowance) return customAllowance(data, now)
  const { wallet } = data
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1
  if (wallet.main <= 0) return ['Kantong Pribadi kosong atau minus, jadi tidak ada jatah harian.']
  return [`Jatah harian: ${formatRupiah(Math.floor(wallet.main / days))}`, `Dari kantong Pribadi ${formatRupiah(wallet.main)} untuk ${days} hari, termasuk hari ini.`]
}

const HOW_TO = [
  [/\bpin\b|kunci|biometrik|sidik/, 'Buka Profil (di HP: Pengaturan), lalu aktifkan "Kunci dengan PIN".'],
  [/password|sandi/, 'Ganti password di Profil. Jika lupa, tekan "Lupa password?" di halaman login.'],
  [/pdf|export|laporan/, 'Di halaman Transaksi, tekan "Export PDF", lalu pilih "Simpan sebagai PDF".'],
  [/jatah/, 'Di halaman Asisten, tekan "Atur jatah harian" pada daftar pertanyaan.'],
  [/pindah/, 'Di Home, tekan "Pindahkan" pada Kantong budget. Di HP bisa juga lewat tombol +.'],
  [/kantong/, 'Di Home, tekan "Buat kantong" pada Kantong budget.'],
  [/target|nabung/, 'Buka menu Target, lalu buat target dengan harganya.'],
  [/saldo/, 'Di Home, tekan "Atur saldo".'],
  [/transaksi|catat/, 'Tekan "Tambah transaksi", atau ketik di sini, misalnya "makan siang 25rb".'],
]

const FOLLOW_UP = /^(kalau|kalo|klo|terus|lalu|(bagaimana|gimana) (kalau|dengan))\b/
const mentionsPeriod = (text) => /hari ini|kemarin|minggu|bulan|hari (terakhir|lalu)|\b(tanggal|tgl)\b/.test(text) || MONTH.test(text)

const USAGE = /\b(buat|untuk|di(pakai|gunakan)) apa\b/
const USAGE_SHOWN = 5

// "buat apa": the spending behind a figure, by category with its largest transactions.
function usageReply({ category, period, pocket }, { transactions }) {
  const inPocket = pocket ? within(transactions, period).filter((t) => (t.pocket_id ?? '') === pocket.id) : within(transactions, period)
  const spent = filterTransactions(inPocket, { type: 'expense', category: category ?? '' }).toSorted((x, y) => y.amount - x.amount)
  const subject = [category, pocket && `dari ${pocket.name}`, period.label].filter(Boolean).join(' ')
  if (!spent.length) return [`Tidak ada pengeluaran ${subject}.`]
  const { expense } = summarize(spent)
  const groups = Object.entries(Object.groupBy(spent, (t) => t.category))
    .map(([name, rows]) => ({ name, rows, total: summarize(rows).expense }))
    .sort((x, y) => y.total - x.total)
  return [
    `Pengeluaran ${subject}: ${formatRupiah(expense)}`,
    ...groups.flatMap(({ name, rows, total }) => [
      `${name}: ${formatRupiah(total)} (${Math.round((total / expense) * 100)}%)`,
      ...rows.slice(0, USAGE_SHOWN).map((t) => `- ${formatRupiah(t.amount)}${t.note ? ` ${t.note}` : ''}, ${formatDate(t.date)}`),
      ...(rows.length > USAGE_SHOWN ? [`dan ${rows.length - USAGE_SHOWN} lainnya`] : []),
    ]),
  ]
}

// Whatever the sentence leaves out comes from the question before it.
function usageQuery(text, previous, data, now) {
  const named = pocketList(data.wallet).find((p) => words(text).includes(words(p.name)))
  // A pocket's name must not also count as a category ("Kos").
  const rest = named ? words(text).replace(words(named.name), ' ') : text
  return {
    kind: 'usage',
    type: 'expense',
    category: findCategory(rest, data.categories) ?? previous.category,
    period: mentionsPeriod(text) || !previous.period ? parsePeriod(text, now) : previous.period,
    pocket: named ? { id: named.id, name: named.name } : previous.pocket,
  }
}

// The answer to a question that a later "kalau ...?" can build on.
function answerQuery(query, data) {
  const build = { expense: totalReply, income: totalReply, difference: differenceReply, largest: largestReply, usage: usageReply }[query.kind]
  return { lines: build(query, data), context: query }
}

function followUp(text, previous, data, now) {
  const category = findCategory(text, data.categories)
  const kind = /pemasukan/.test(text) ? 'income' : /pengeluaran/.test(text) ? 'expense' : null
  if (!category && !kind && !mentionsPeriod(text)) return null
  return answerQuery(
    {
      ...previous,
      // A breakdown stays one unless the question turns to income.
      kind: previous.kind === 'usage' && kind !== 'income' ? 'usage' : (kind ?? previous.kind),
      type: kind ?? previous.type,
      category: category ?? previous.category,
      period: mentionsPeriod(text) ? parsePeriod(text, now) : previous.period,
    },
    data,
  )
}

// Commands change data, so they only describe what would happen; runCommand does it after a confirmation.
const MOVE = /^pindah(kan)?\b/i
const CREATE = /^(buat|bikin|tambah)(kan)? kantong\b/i

const pocketList = (wallet) => [{ id: '', name: 'Pribadi', balance: wallet.main }, ...wallet.pockets]

function moveCommand(text, wallet) {
  const money = parseAmount(text)
  if (!money) return { lines: ['Berapa yang dipindahkan? Misalnya "pindahkan 50rb ke Uang saku".'] }
  const rest = text.replace(MOVE, ' ').replace(money.text, ' ').replace(/\brp\b\.?/gi, ' ')
  const named = (keyword) => rest.match(new RegExp(`\\b${keyword}\\s+(.+?)(?=\\s+(?:dari|ke)\\b|$)`, 'i'))?.[1]
  const [fromName, toName] = [named('dari'), named('ke')]
  const pockets = pocketList(wallet)
  // A side left out means the main pocket.
  const find = (name) => (name ? pockets.find((p) => words(p.name) === words(name)) : pockets[0])
  const from = find(fromName)
  const to = find(toName)
  if ((!fromName && !toName) || !from || !to) {
    return { lines: ['Sebutkan kantongnya, misalnya "pindahkan 50rb dari Pribadi ke Uang saku".', `Kantong yang ada: ${pockets.map((p) => p.name).join(', ')}`] }
  }
  const command = { type: 'move', from: from.id, to: to.id, amount: money.amount }
  const invalid = validateMove(command, wallet)
  if (invalid) return { lines: [invalid] }
  return { lines: [`Pindahkan ${formatRupiah(money.amount)} dari ${from.name} ke ${to.name}?`], command }
}

function validateCreate({ name, amount }, wallet) {
  if (!name) return 'Apa nama kantongnya? Misalnya "buat kantong Kos 200rb".'
  if (name.length > 30) return 'Nama kantong maksimal 30 karakter.'
  const taken = [...pocketList(wallet), ...(wallet.targets ?? [])].some((p) => words(p.name) === words(name))
  if (taken) return `Kantong atau target "${name}" sudah ada.`
  return validateAmount(amount, wallet.main, { allowZero: true })
}

function createCommand(text, wallet) {
  const money = parseAmount(text)
  const name = text
    .replace(CREATE, ' ')
    .replace(money?.text ?? '', ' ')
    .replace(/\b(isi|dengan|sebesar|rp)\b\.?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const command = { type: 'create', name, amount: money?.amount ?? 0 }
  const invalid = validateCreate(command, wallet)
  if (invalid) return { lines: [invalid] }
  return { lines: [`Buat kantong "${name}" dengan isi ${formatRupiah(command.amount)} dari Pribadi?`], command }
}

// Checked again here: balances may have changed since the question was shown.
// actions: { movePocket, createPocket }. Resolves to an error message, or nothing on success.
export async function runCommand(command, wallet, actions, now = new Date()) {
  if (command.type === 'move') {
    const gone = [command.from, command.to].some((id) => !pocketList(wallet).some((p) => p.id === id))
    if (gone) return 'Kantongnya sudah tidak ada.'
    return validateMove(command, wallet) ?? actions.movePocket(command.from || null, command.to || null, command.amount)
  }
  return validateCreate(command, wallet) ?? actions.createPocket(command.name, command.amount, today(now))
}

// { lines } to show, plus { entry } when the sentence describes a transaction, and { context }
// to hand back with the next message.
export function reply(input, data, now = new Date(), context = {}) {
  const text = input.trim().toLowerCase()
  if (MOVE.test(text)) return moveCommand(input.trim(), data.wallet)
  if (CREATE.test(text)) return createCommand(input.trim(), data.wallet)
  const entry = parseEntry(input.trim(), data.categories, now)
  if (entry) {
    // Only a bare amount (and date) completes the sentence that was missing one.
    const full = context.pending && !entry.note ? parseEntry(`${context.pending} ${input.trim()}`, data.categories, now) : entry
    return { lines: ['Periksa formulirnya, lalu tekan Simpan.'], entry: full }
  }
  if (USAGE.test(text)) return answerQuery(usageQuery(text, context, data, now), data)
  if (context.kind && FOLLOW_UP.test(text)) {
    const next = followUp(text, context, data, now)
    if (next) return next
  }
  const answer = (lines) => ({ lines })
  if (/\b(cara|gimana|bagaimana)\b/.test(text)) {
    const topic = HOW_TO.find(([pattern]) => pattern.test(text))
    if (topic) return answer([topic[1]])
  }
  if (/jatah|boleh jajan/.test(text)) return answer(allowanceReply(data, now))
  if (/target/.test(text)) return answer(targetReply(data, now))
  if (/banding|lebih (boros|hemat)/.test(text)) return answer(compareReply(data, now))
  const category = findCategory(text, data.categories)
  const period = parsePeriod(text, now)
  const ask = (kind) => answerQuery({ kind, type: /pemasukan/.test(text) ? 'income' : 'expense', category, period }, data)
  if (/terbesar/.test(text)) return ask('largest')
  if (/boros/.test(text)) return answer(topReply(data, now))
  if (/selisih/.test(text)) return ask('difference')
  if (/saldo|sisa|kantong/.test(text)) return answer(balanceReply(data))
  if (/pemasukan|penghasilan/.test(text)) return ask('income')
  if (/pengeluaran|keluar|habis|berapa/.test(text) && (category || !/berapa/.test(text) || mentionsPeriod(text))) return ask('expense')
  // "kemarin makan siang" may be a question or an unfinished entry: answer, and still accept an amount.
  if (category && mentionsPeriod(text)) {
    const answered = ask('expense')
    return { ...answered, context: { ...answered.context, pending: input.trim() } }
  }
  if (category) return { lines: ['Berapa nominalnya? Ketik saja, misalnya "25rb".'], context: { pending: input.trim() } }
  return { lines: ['Saya belum paham. Pilih pertanyaan yang tersedia, atau ketik transaksi seperti "makan siang 25rb".'] }
}
