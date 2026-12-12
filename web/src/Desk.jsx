import { useState } from 'react'
import * as api from './api.js'
import { PhotoButton, shrink } from './Photo.jsx'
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
  const [form, setForm] = useState(book ?? { title: '', emoji: '📘', photo: null })
  const [message, setMessage] = useState('')
  const set = (changes) => setForm((f) => ({ ...f, ...changes }))

  // la photo devient la couverture, et l'IA propose le titre
  const addPhoto = async (file) => {
    setMessage('👀 Je lis le titre…')
    try {
      const small = await shrink(file, 500)
      set({ photo: small })
      const { title } = await api.recognize('cover', await shrink(file, 1024))
      if (title) set({ title })
      setMessage(title ? 'Est-ce le bon titre ?' : 'Je n’arrive pas à lire. Écris le titre !')
    } catch (e) {
      setMessage(`${e.message}. Écris le titre !`)
    }
  }

  return (
    <Form
      title={book ? 'Modifier le livre' : 'Nouveau livre'}
      ready={form.title.trim()}
      onSave={() => api.saveBook({ ...form, color: pick(BOOK_EMOJIS, form.emoji) })}
      onDelete={book && (() => api.deleteBook(book.id))}
      onClose={onClose}
    >
      <PhotoButton shape="book" label="Photo de la couverture" onPhoto={addPhoto} />
      {message && <p role="status">{message}</p>}
      {form.photo && <Cover book={form} />}
      <label>Le titre
        <input maxLength={150} value={form.title} onChange={(e) => set({ title: e.target.value })} />
      </label>
      {!form.photo && <Choices list={BOOK_EMOJIS} value={form.emoji} onChange={(emoji) => set({ emoji })} />}
    </Form>
  )
}

function ReaderForm({ reader, onClose }) {
  const [name, setName] = useState(reader?.name ?? '')
  const [avatar, setAvatar] = useState(reader?.avatar ?? AVATARS[0])
  const [code, setCode] = useState(reader?.code ?? '')
  const [message, setMessage] = useState('')

  // photo de la carte ou d'un papier : l'IA lit, on peut corriger
  const readName = async (file) => {
    setMessage('👀 Je lis le prénom…')
    try {
      const { name: read, code: barcode } = await api.recognize('name', await shrink(file, 1400))
      if (read) setName(read)
      if (barcode) setCode(barcode)
      setMessage(read ? 'Est-ce juste ?' : 'Je n’arrive pas à lire. Écris le prénom !')
    } catch (e) {
      setMessage(`${e.message}. Écris le prénom !`)
    }
  }

  return (
    <Form
      title={reader ? 'Modifier' : 'Nouvelle personne'}
      ready={name.trim()}
      onSave={() => api.saveReader({ id: reader?.id, name, code, avatar, color: pick(AVATARS, avatar) })}
      onDelete={reader && (() => api.deleteReader(reader.id))}
      onClose={onClose}
    >
      <PhotoButton shape="card" label="Photo de la carte" onPhoto={readName} />
      {message && <p role="status">{message}</p>}
      <label>Son prénom
        <input maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>Le code-barres de sa carte
        <input inputMode="numeric" maxLength={20} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      </label>
      <Choices list={AVATARS} value={avatar} onChange={setAvatar} />
    </Form>
  )
}

// Le prénom en gros : c'est lui que l'IA lit sur la carte
function Card({ reader }) {
  return (
    <div className="member-card" style={{ '--color': reader.color }}>
      <span className="emoji">{reader.avatar}</span>
      <strong>{reader.name}</strong>
      {reader.code && <span>{reader.code}</span>}
    </div>
  )
}

// Le nouveau secret se donne deux fois, pour être sûre de s'en souvenir
function SecretForm() {
  const [kind, setKind] = useState('word')
  const [first, setFirst] = useState('')
  const [value, setValue] = useState('')
  const [message, setMessage] = useState('')
  const ready = kind === 'pictures' ? [...value].length === 3 : value.trim()

  const restart = (next = kind) => {
    setKind(next)
    setFirst('')
    setValue('')
  }

  const submit = async (e) => {
    e.preventDefault()
    const typed = value.trim()
    if (!first) {
      setFirst(typed)
      setValue('')
      setMessage('')
      return
    }
    if (typed.toLowerCase() !== first.toLowerCase()) {
      setMessage('Ce n’est pas pareil. Recommence !')
      return restart()
    }
    try {
      await api.saveSecret(kind, typed)
      setMessage('Nouveau secret enregistré 🤫')
      restart()
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <form className="column panel" onSubmit={submit}>
      <h2>Changer mon secret</h2>
      <div className="tabs">
        <button type="button" className={kind === 'word' ? 'on' : ''} onClick={() => restart('word')}>✏️ Mon mot de passe</button>
        <button type="button" className={kind === 'pictures' ? 'on' : ''} onClick={() => restart('pictures')}>🖼️ Mes 3 images</button>
      </div>
      <p><strong>{first ? '2. Encore une fois' : '1. Mon nouveau secret'}</strong></p>
      {kind === 'pictures' ? (
        <PictureChoice value={value} onChange={setValue} />
      ) : (
        <input type="password" maxLength={30} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Nouveau mot de passe" />
      )}
      <button className="small green" disabled={!ready}>{first ? '✔ Enregistrer' : 'Suivant ➡️'}</button>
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
