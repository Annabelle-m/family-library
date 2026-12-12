import { useState } from 'react'
import * as api from './api.js'
import { Title } from './ui.jsx'

// La page d'entrée du jeu en ligne
export function Gate({ onOpen }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [visible, setVisible] = useState(false)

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
        <div className="password-field">
          <input type={visible ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Mot de passe" placeholder="Mot de passe" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck="false" />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Cacher le mot de passe' : 'Afficher le mot de passe'}>{visible ? '🙈' : '👁️'}</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="big-button green" disabled={!password}>🔓 Entrer</button>
      </form>
    </main>
  )
}
