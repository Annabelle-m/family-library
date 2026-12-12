import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import * as api from './api.js'
import { Scanner, shrink } from './Scan.jsx'
import { Cover, Title, longDate } from './ui.jsx'

const PICTURES = ['🐱', '🐶', '🦄', '⭐', '🌈', '🍓', '🚀', '🌸', '🐠']
const BOOK_EMOJIS = ['📘', '🐱', '🐉', '🌙', '🚀', '🌳', '🎂', '🦄', '🐠', '👑', '🦖', '⚽']
const AVATARS = ['🐰', '🐻', '🦊', '🐢', '🐼', '🦁', '🐸', '🦄', '🐵', '🐧', '👧', '👦']
const COLORS = ['#e8604c', '#4a5fc1', '#3a9d5d', '#d9477a', '#2f8f83', '#e39b2d', '#8e6ad8', '#2b8fc4']
const pick = (list, value) => COLORS[list.indexOf(value) % COLORS.length] ?? COLORS[0]

function PictureChoice({ value, onChange }) {
  const chosen = [...value]
  return (
    <>
      <p className="slots" aria-label="Images choisies">
        {[0, 1, 2].map((i) => <span key={i}>{chosen[i]}</span>)}
      </p>
      <div className="pictures">
        {PICTURES.map((p) => (
          <button type="button" key={p} onClick={() => onChange(chosen.length >= 3 ? p : value + p)}>{p}</button>
        ))}
      </div>
    </>
  )
}

export function Lock({ onOpen }) {
  const [kind, setKind] = useState('pictures')
  const [pictures, setPictures] = useState('')
  const [word, setWord] = useState('')
  const [error, setError] = useState('')

  const tryOpen = async (value) => {
    try {
      await api.login(kind, value)
      onOpen()
    } catch (e) {
      setError(e.message)
      setPictures('')
      setWord('')
    }
  }

  return (
    <>
      <Title>Ton secret ?</Title>
      <div className="tabs">
        <button className={kind === 'pictures' ? 'on' : ''} onClick={() => setKind('pictures')}>🖼️ 3 images</button>
        <button className={kind === 'word' ? 'on' : ''} onClick={() => setKind('word')}>✏️ J’écris</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {kind === 'pictures' ? (
        <PictureChoice
          value={pictures}
          onChange={(value) => {
            setPictures(value)
            setError('')
            if ([...value].length === 3) tryOpen(value)
          }}
        />
      ) : (
        <form className="column" onSubmit={(e) => { e.preventDefault(); tryOpen(word) }}>
          <input type="password" value={word} onChange={(e) => setWord(e.target.value)} aria-label="Mot secret" autoFocus />
          <button className="big-button green">🔓 Ouvrir</button>
        </form>
      )}
    </>
  )
}

function Choices({ list, value, onChange }) {
  return (
    <div className="pictures">
      {list.map((e) => (
        <button type="button" key={e} className={e === value ? 'on' : ''} aria-pressed={e === value} onClick={() => onChange(e)}>{e}</button>
      ))}
    </div>
  )
}

// Ajouter ou modifier, puis supprimer avec une confirmation
function Form({ title, onSave, onDelete, onClose, ready, children }) {
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')

  const run = async (action) => {
    try {
      await action()
      onClose()
    } catch (e) {
      setError(e.message)
      setAsking(false)
    }
  }

  return (
    <form className="column panel" onSubmit={(e) => { e.preventDefault(); run(onSave) }}>
      <h2>{title}</h2>
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      {asking ? (
        <div className="row">
          <strong>Tu es sûre ?</strong>
          <button type="button" className="small red" onClick={() => run(onDelete)}>Oui, supprimer</button>
          <button type="button" className="small" onClick={() => setAsking(false)}>Non</button>
        </div>
      ) : (
        <div className="row">
          <button className="small green" disabled={!ready}>✔ Enregistrer</button>
          <button type="button" className="small" onClick={onClose}>Annuler</button>
          {onDelete && <button type="button" className="small red" onClick={() => setAsking(true)}>🗑 Supprimer</button>}
        </div>
      )}
    </form>
  )
}

function BookForm({ book, onClose }) {
  const [form, setForm] = useState(book ?? { code: '', title: '', emoji: '📘', photo: null })
  const set = (changes) => setForm((f) => ({ ...f, ...changes }))

  const addPhoto = async (event) => {
    const file = event.target.files[0]
    if (file) set({ photo: (await shrink(file, 500)).toDataURL('image/jpeg', 0.8) })
  }

  return (
    <Form
      title={book ? 'Modifier le livre' : 'Nouveau livre'}
      ready={form.code.trim() && form.title.trim()}
      onSave={() => api.saveBook({ ...form, color: pick(BOOK_EMOJIS, form.emoji) })}
      onDelete={book && (() => api.deleteBook(book.id))}
      onClose={onClose}
    >
      <Scanner onCode={(code) => set({ code: code.slice(0, 20) })} />
      <label>Le code du livre
        <input inputMode="numeric" maxLength={20} value={form.code} onChange={(e) => set({ code: e.target.value })} />
      </label>
      <label>Le titre
        <input maxLength={150} value={form.title} onChange={(e) => set({ title: e.target.value })} />
      </label>
      <label className="small">
        📸 Photo de la couverture
        <input type="file" accept="image/*" capture="environment" onChange={addPhoto} hidden />
      </label>
      {form.photo ? (
        <div className="row">
          <Cover book={form} />
          <button type="button" className="small" onClick={() => set({ photo: null })}>Enlever la photo</button>
        </div>
      ) : (
        <Choices list={BOOK_EMOJIS} value={form.emoji} onChange={(emoji) => set({ emoji })} />
      )}
    </Form>
  )
}

function ReaderForm({ reader, onClose }) {
  const [name, setName] = useState(reader?.name ?? '')
  const [avatar, setAvatar] = useState(reader?.avatar ?? AVATARS[0])

  return (
    <Form
      title={reader ? 'Modifier' : 'Nouvelle personne'}
      ready={name.trim()}
      onSave={() => api.saveReader({ id: reader?.id, name, avatar, color: pick(AVATARS, avatar) })}
      onDelete={reader && (() => api.deleteReader(reader.id))}
      onClose={onClose}
    >
      <label>Son prénom
        <input maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <Choices list={AVATARS} value={avatar} onChange={setAvatar} />
    </Form>
  )
}

function Card({ reader }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(`CARTE-${reader.id}`, { width: 300, margin: 1 }).then(setQr)
  }, [reader.id])

  return (
    <div className="member-card" style={{ '--color': reader.color }}>
      <span className="emoji">{reader.avatar}</span>
      <strong>{reader.name}</strong>
      {qr && <img src={qr} alt={`Code de la carte ${reader.id}`} />}
      <span>Carte n° {reader.id}</span>
    </div>
  )
}

function SecretForm() {
  const [pictures, setPictures] = useState('')
  const [word, setWord] = useState('')
  const [message, setMessage] = useState('')
  const ready = [...pictures].length === 3 && word.trim()

  const save = async (e) => {
    e.preventDefault()
    try {
      await api.saveSecret(pictures, word.trim())
      setMessage('Nouveau secret enregistré 🤫')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <form className="column panel" onSubmit={save}>
      <h2>Changer mon secret</h2>
      <PictureChoice value={pictures} onChange={setPictures} />
      <label>Et mon mot secret
        <input maxLength={30} value={word} onChange={(e) => setWord(e.target.value)} />
      </label>
      <button className="small green" disabled={!ready}>✔ Enregistrer</button>
      {message && <p role="status">{message}</p>}
    </form>
  )
}

export function Desk({ data, refresh }) {
  const [tab, setTab] = useState('books')
  const [editing, setEditing] = useState(null) // { item } pendant une saisie

  const close = () => {
    setEditing(null)
    refresh()
  }

  if (editing) {
    return tab === 'books'
      ? <BookForm book={editing.item} onClose={close} />
      : <ReaderForm reader={editing.item} onClose={close} />
  }

  return (
    <>
      <div className="tabs">
        {[['books', '📚 Mes livres'], ['readers', '🧑‍🤝‍🧑 Les gens'], ['cards', '🪪 Les cartes'], ['secret', '🤫 Mon secret']].map(([key, label]) => (
          <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'books' && (
        <div className="grid">
          <button className="item add" onClick={() => setEditing({})}><span className="emoji">➕</span>Ajouter un livre</button>
          {data.books.map((b) => {
            const who = data.readers.find((r) => r.id === b.readerId)
            return (
              <button key={b.id} className="item" onClick={() => setEditing({ item: b })}>
                <Cover book={b} />
                <strong>{b.title}</strong>
                <small>n° {b.code}</small>
                <small>{who ? `${who.avatar} ${who.name}, jusqu’au ${longDate(b.dueAt)}` : '✅ Ici'}</small>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'readers' && (
        <div className="grid">
          <button className="item add" onClick={() => setEditing({})}><span className="emoji">➕</span>Ajouter</button>
          {data.readers.map((r) => (
            <button key={r.id} className="item" onClick={() => setEditing({ item: r })}>
              <span className="emoji">{r.avatar}</span>
              <strong>{r.name}</strong>
              <small>carte n° {r.id}</small>
            </button>
          ))}
        </div>
      )}

      {tab === 'cards' && (
        <>
          <button className="small no-print" onClick={() => window.print()}>🖨️ Imprimer les cartes</button>
          <div className="grid cards">{data.readers.map((r) => <Card key={r.id} reader={r} />)}</div>
        </>
      )}

      {tab === 'secret' && <SecretForm />}
    </>
  )
}
