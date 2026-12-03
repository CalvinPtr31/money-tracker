import { useCallback, useEffect, useState } from 'react'
import { summarizePockets, walletWithout } from './pockets.js'
import { supabase } from './supabase.js'
import { CATEGORIES, today } from './transactions.js'

const PAGE = 1000

// Supabase caps one response at 1000 rows by default, so page through all of them.
async function fetchAll(table, ...order) {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select('*')
    for (const column of order) query = query.order(column, { ascending: false })
    const { data, error } = await query.order('id').range(from, from + PAGE - 1)
    if (error) return { error }
    rows.push(...data)
    if (data.length < PAGE) return { rows }
  }
}

// An app deployed before categories.sql has run must keep working, just without custom categories.
async function fetchCategories() {
  const result = await fetchAll('categories', 'created_at')
  return ['PGRST205', '42P01'].includes(result.error?.code) ? { rows: [] } : result
}

async function fetchData() {
  const [transactions, anchors, pockets, moves, categories] = await Promise.all([
    fetchAll('transactions', 'date', 'created_at'),
    supabase.from('balance_anchors').select('*').order('created_at', { ascending: false }).limit(1),
    fetchAll('pockets', 'created_at'),
    fetchAll('pocket_moves', 'created_at'),
    fetchCategories(),
  ])
  const error = transactions.error ?? anchors.error ?? pockets.error ?? moves.error ?? categories.error
  if (error) return { error }
  return {
    data: {
      transactions: transactions.rows,
      anchor: anchors.data[0] ?? null,
      pockets: pockets.rows.toReversed(),
      moves: moves.rows,
      categories: categories.rows.toReversed(),
    },
  }
}

export function useTransactions() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const show = useCallback((result) => {
    setError(result.error?.message ?? '')
    if (result.data) setData(result.data)
  }, [])

  const load = () => fetchData().then(show)

  useEffect(() => {
    fetchData().then(show)
  }, [show])

  // Runs one write, reloads, and returns the error message if it failed.
  async function write(request) {
    const { error } = await request
    if (error) return error.message
    await load()
  }

  const add = (t, cover) =>
    write(
      supabase.rpc('add_transaction', {
        p_type: t.type,
        p_amount: t.amount,
        p_category: t.category,
        p_date: t.date,
        p_note: t.note,
        p_pocket: t.pocket_id,
        p_cover_from: cover.from,
        p_cover_amount: cover.amount,
      }),
    )

  const update = (id, t, cover) =>
    write(
      supabase.rpc('update_transaction', {
        p_id: id,
        p_type: t.type,
        p_amount: t.amount,
        p_category: t.category,
        p_date: t.date,
        p_note: t.note,
        p_pocket: t.pocket_id,
        p_cover_from: cover.from,
        p_cover_amount: cover.amount,
      }),
    )

  // What the edit form needs: the wallet without this transaction, and its current cover.
  const editContext = (id) => ({
    wallet: walletWithout(id, data.transactions, data.anchor, data.pockets, data.moves),
    cover: data.moves.find((m) => m.transaction_id === id),
  })

  async function remove(id) {
    const failure = await write(supabase.from('transactions').delete().eq('id', id))
    if (failure) setError(failure)
  }

  const setBalance = (amount, date) => write(supabase.from('balance_anchors').insert({ amount, date }))

  const createPocket = (name, amount, date) =>
    write(supabase.rpc('create_pocket', { p_name: name, p_date: date, p_amount: amount }))

  const setPocketDate = (id, date) => write(supabase.from('pockets').update({ date }).eq('id', id))

  const movePocket = (from, to, amount) =>
    write(supabase.from('pocket_moves').insert({ from_pocket: from, to_pocket: to, amount }))

  // shortcut: leftover comes from this device's data; compute it in SQL if several devices edit at once.
  const refillPocket = (id, leftover, amount) =>
    write(supabase.rpc('refill_pocket', { p_pocket: id, p_leftover: leftover, p_amount: amount }))

  const createTarget = ({ name, target, deadline }) =>
    write(supabase.from('pockets').insert({ name, target, deadline, date: today() }))

  const completeTarget = (id) =>
    write(supabase.from('pockets').update({ archived: true, completed_at: new Date().toISOString() }).eq('id', id))

  const createCategory = (name) => write(supabase.from('categories').insert({ name }))

  const renameCategory = (id, name) => write(supabase.rpc('rename_category', { p_id: id, p_name: name }))

  const deleteCategory = (id) => write(supabase.rpc('delete_category', { p_id: id }))

  const archivePocket = (id) => write(supabase.from('pockets').update({ archived: true }).eq('id', id))

  return {
    transactions: data?.transactions ?? null,
    anchor: data?.anchor ?? null,
    wallet: data && summarizePockets(data.transactions, data.anchor, data.pockets, data.moves),
    // Includes archived pockets, so old transactions keep their pocket name.
    pocketNames: new Map(data?.pockets.map((p) => [p.id, p.name])),
    moves: data?.moves ?? [],
    categories: [...CATEGORIES, ...(data?.categories.map((c) => c.name) ?? [])],
    customCategories: data?.categories ?? [],
    createCategory,
    renameCategory,
    deleteCategory,
    completedTargets: data?.pockets.filter((p) => p.completed_at) ?? [],
    createTarget,
    completeTarget,
    error,
    setError,
    load,
    add,
    update,
    editContext,
    remove,
    setBalance,
    createPocket,
    setPocketDate,
    movePocket,
    refillPocket,
    archivePocket,
  }
}
