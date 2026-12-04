import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router'
import Button from '../../components/Button.jsx'
import Modal from '../../components/Modal.jsx'
import TransactionForm from '../../components/TransactionForm.jsx'
import { QUESTIONS, draftPocket, reply, runCommand } from '../../lib/assistant.js'
import { displayName } from '../../lib/profile.js'
import AllowanceSettings from './AllowanceSettings.jsx'

const greeting = (name) => ({ lines: [`Halo ${name}! Aku asisten keuanganmu. Ada yang bisa aku bantu?`] })

function Assistant({ user }) {
  const { transactions, wallet, categories, add, movePocket, createPocket } = useOutletContext()
  // shortcut: the chat lives only while this page is open; persist it if users ask for history.
  const [messages, setMessages] = useState(() => [greeting(displayName(user))])
  const [draft, setDraft] = useState(null)
  const end = useRef(null)
  // What the last answer was about, so "kalau transport?" and a late amount make sense.
  const context = useRef(undefined)
  const closeButton = useRef(null)
  // A ref, because a second tap can arrive before the buttons re-render as disabled.
  const running = useRef(false)
  // Narrow screens only: the questions slide in from the right. Wide screens always show them.
  const [showSide, setShowSide] = useState(false)
  const allowance = user.user_metadata?.allowance ?? null

  // Keeps the newest message in view, also when the on-screen keyboard resizes the page.
  useEffect(() => {
    const showLatest = () => end.current.scrollIntoView({ block: 'nearest' })
    showLatest()
    window.visualViewport?.addEventListener('resize', showLatest)
    return () => window.visualViewport?.removeEventListener('resize', showLatest)
  }, [messages])

  useEffect(() => {
    if (!showSide) return
    closeButton.current.focus()
    const onKey = (event) => {
      // An open dialog handles its own Escape.
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) setShowSide(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showSide])

  const say = (...added) => setMessages((all) => [...all, ...added])

  function ask(text) {
    const answer = reply(text, { transactions, wallet, categories, allowance }, new Date(), context.current)
    context.current = answer.context
    if (answer.entry) answer.entry = draftPocket(answer.entry, allowance, wallet)
    say({ mine: true, lines: [text] }, answer)
    if (answer.entry) setDraft(answer.entry)
  }

  const settle = (index, state) => setMessages((all) => all.map((m, i) => (i === index ? { ...m, state } : m)))

  async function confirm(index, command) {
    if (running.current) return
    running.current = true
    settle(index, 'busy')
    const failure = await runCommand(command, wallet, { movePocket, createPocket })
    running.current = false
    settle(index, failure ? undefined : 'done')
    say({ lines: [failure ?? 'Selesai.'] })
  }

  function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const text = new FormData(form).get('message').trim()
    if (!text) return
    ask(text)
    form.reset()
  }

  async function save(transaction, cover) {
    const failure = await add(transaction, cover)
    if (!failure) {
      setDraft(null)
      say({ lines: ['Transaksi tersimpan.'] })
    }
    return failure
  }

  return (
    <>
      <section className="panel assistant">
        <div className="page-head">
          <h1>Asisten</h1>
          <button type="button" className="mobile-only" aria-expanded={showSide} onClick={() => setShowSide(true)}>
            Pertanyaan
          </button>
        </div>
        <div className="assistant-body">
          <div className="chat-column">
            <div className="chat" role="log" aria-label="Percakapan">
              {messages.map((message, i) => (
                <div key={i} className={message.mine ? 'bubble mine' : 'bubble'}>
                  {message.lines.map((line, j) => <p key={j}>{line}</p>)}
                  {message.entry && <Button variant="link" onClick={() => setDraft(message.entry)}>Buka formulir</Button>}
                  {message.command && message.state !== 'done' && message.state !== 'cancelled' && (
                    <div className="actions">
                      <Button disabled={message.state === 'busy'} onClick={() => confirm(i, message.command)}>Konfirmasi</Button>
                      <Button variant="link" disabled={message.state === 'busy'} onClick={() => settle(i, 'cancelled')}>Batal</Button>
                    </div>
                  )}
                  {message.state === 'cancelled' && <p className="muted">Dibatalkan.</p>}
                </div>
              ))}
              <span ref={end} />
            </div>
            <form className="chat-input" onSubmit={handleSubmit}>
              <input name="message" aria-label="Pesan" placeholder="Ketik di sini" autoComplete="off" maxLength={200} />
              {/* Not taking focus keeps the on-screen keyboard open after sending. */}
              <Button type="submit" onPointerDown={(event) => event.preventDefault()}>Kirim</Button>
            </form>
          </div>
          {showSide && <div className="side-backdrop" onClick={() => setShowSide(false)} />}
          <div className={showSide ? 'side open' : 'side'} role="group" aria-label="Pertanyaan siap pakai">
            <button type="button" className="mobile-only" ref={closeButton} onClick={() => setShowSide(false)}>Tutup</button>
            {QUESTIONS.map((question) => (
              <Button key={question} onClick={() => { setShowSide(false); ask(question) }}>{question}</Button>
            ))}
            <AllowanceSettings wallet={wallet} allowance={allowance} />
          </div>
        </div>
      </section>
      {draft && (
        <Modal label="Tambah transaksi" onClose={() => setDraft(null)}>
          <TransactionForm wallet={wallet} categories={categories} draft={draft} onSubmit={save} />
          <Button variant="link" onClick={() => setDraft(null)}>Batal</Button>
        </Modal>
      )}
    </>
  )
}

export default Assistant
