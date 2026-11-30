import { FormEvent, useState } from "react"

import { Link } from "react-router"

import AccountShell from "../components/AccountShell"

import Icon from "../components/Icon"

import { requestPasswordReset, resetCustomerPassword } from "../data/authApi"

export default function RecuperarContrasena() {
  const [email, setEmail] = useState("")

  const [token, setToken] = useState("")

  const [password, setPassword] = useState("")

  const [confirmation, setConfirmation] = useState("")

  const [showResetFields, setShowResetFields] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)

  const [notice, setNotice] = useState("")

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setIsSubmitting(true)

    setNotice("")

    try {
      const message = await requestPasswordReset(email.trim())

      setNotice(message)

      setShowResetFields(true)
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No pudimos enviar la recuperación.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (password !== confirmation) {
      setNotice("Las contraseñas deben coincidir.")

      return
    }

    setIsSubmitting(true)

    setNotice("")

    try {
      const message = await resetCustomerPassword({
        email: email.trim(),

        token: token.trim(),

        password,

        password_confirmation: confirmation,
      })

      setNotice(message)
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No pudimos restablecer la contraseña.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AccountShell
      eyebrow="Recuperación"
      title="Restablecé tu contraseña."
      description="Pedí el enlace o código de recuperación y usalo junto con tu correo."
    >
      <div>
        <p className="text-xs font-extrabold tracking-[0.16em] text-sky-500 uppercase">
          Recuperar contraseña
        </p>
      </div>

      {notice && (
        <p
          className="mt-6 rounded-2xl border border-sky-100 bg-sky-50 p-4 text-sm leading-6 text-sky-950"
          role="status"
        >
          {notice}
        </p>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleRequest}>
        <label className="block text-xs font-bold text-slate-700">
          Correo electrónico
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
            placeholder="nombre@correo.com"
            autoComplete="email"
            required
          />
        </label>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sky-950 px-6 text-sm font-bold text-white disabled:opacity-60"
        >
          {isSubmitting ? "Enviando..." : "Enviar recuperación"}
          <Icon name="arrow" className="h-4 w-4" />
        </button>
      </form>

      {showResetFields && (
        <form
          className="mt-7 space-y-4 border-t border-sky-100 pt-6"
          onSubmit={handleReset}
        >
          <label className="block text-xs font-bold text-slate-700">
            Código o token recibido
            <input
              value={token}
              onChange={(event) => setToken(event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-sky-400"
              required
            />
          </label>
          <label className="block text-xs font-bold text-slate-700">
            Nueva contraseña
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-sky-400"
              autoComplete="new-password"
              minLength={6}
              required
            />
          </label>
          <label className="block text-xs font-bold text-slate-700">
            Confirmar contraseña
            <input
              type="password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-sky-400"
              autoComplete="new-password"
              required
            />
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-12 w-full rounded-full bg-sky-950 px-6 text-sm font-bold text-white disabled:opacity-60"
          >
            Restablecer contraseña
          </button>
        </form>
      )}

      <Link
        to="/iniciar-sesion"
        className="mt-7 block text-center text-sm font-bold text-sky-700 hover:text-sky-950"
      >
        Volver a iniciar sesión
      </Link>
    </AccountShell>
  )
}
