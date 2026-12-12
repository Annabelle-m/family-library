import { useState } from 'react'
import * as api from './api.js'
import { Title } from './ui.jsx'

// La page d'entrée du jeu en ligne
export function Gate({ onOpen }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.enter(password)
      onOpen()
    } catch (err) {
      setError(err.message)
      setPassword('')
    }
  }

  return (
    <main>
      <Title>Ma bibliothèque</Title>
      <form className="column" onSubmit={submit}>
        <span className="emoji" aria-hidden="true">🔐</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Mot de passe" placeholder="Mot de passe" autoComplete="current-password" />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="big-button green" disabled={!password}>🔓 Entrer</button>
      </form>
    </main>
  )
}
