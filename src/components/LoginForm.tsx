import { useState } from 'react'

interface LoginFormProps {
  onLogin: (email: string, password: string) => Promise<Error | null>
}

export function LoginForm({ onLogin }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const err = await onLogin(email, password)
    if (err) setError(err.message)
    setSubmitting(false)
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      {/* Stable id/name and these autocomplete tokens let password managers fill and save */}
      <label>
        Email
        <input
          type="email"
          id="email"
          name="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          data-autofocus
        />
      </label>
      <label>
        Password
        <input
          type="password"
          id="current-password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error && <p className="form-error">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  )
}
