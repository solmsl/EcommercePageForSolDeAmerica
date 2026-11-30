import { FormEvent, useEffect, useState } from "react"

import { Link, useNavigate } from "react-router"

import AccountShell from "../components/AccountShell"

import Icon from "../components/Icon"

import {
  getCustomerProfile,
  logoutCustomer,
  updateCustomerProfile,
  type CustomerUser,
} from "../data/authApi"

export default function Perfil() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState<CustomerUser | null>(null)

  const [name, setName] = useState("")

  const [email, setEmail] = useState("")

  const [telefono, setTelefono] = useState("")

  const [isLoading, setIsLoading] = useState(true)

  const [isSubmitting, setIsSubmitting] = useState(false)

  const [notice, setNotice] = useState("")

  useEffect(() => {
    getCustomerProfile()

      .then((loadedProfile) => {
        setProfile(loadedProfile)

        setName(loadedProfile.name)

        setEmail(loadedProfile.email)

        setTelefono(loadedProfile.telefono ?? "")
      })

      .catch((error: unknown) => {
        setNotice(
          error instanceof Error
            ? error.message
            : "No pudimos cargar tu perfil.",
        )
      })

      .finally(() => setIsLoading(false))
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setIsSubmitting(true)

    setNotice("")

    try {
      const updatedProfile = await updateCustomerProfile({
        name: name.trim(),

        email: email.trim(),

        telefono: telefono.trim(),
      })

      setProfile(updatedProfile)

      setNotice("Tus datos se actualizaron correctamente.")
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No pudimos actualizar tu perfil.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClass =
    "h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-4 focus:ring-sky-100"

  return (
    <AccountShell
      eyebrow="Mi cuenta"
      title="Tus datos de cliente."
      description="Podés consultar y actualizar la información asociada a tu cuenta."
    >
      {isLoading ? (
        <p className="text-sm text-slate-500" role="status">
          Cargando perfil...
        </p>
      ) : (
        <>
          {notice && (
            <p
              className="mb-6 rounded-2xl border border-sky-100 bg-sky-50 p-4 text-sm leading-6 text-sky-950"
              role="status"
            >
              {notice}
            </p>
          )}

          {profile && (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <label className="block text-xs font-bold text-slate-700">
                Nombre
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={`${inputClass} mt-2`}
                  autoComplete="name"
                  required
                />
              </label>
              <label className="block text-xs font-bold text-slate-700">
                Correo electrónico
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={`${inputClass} mt-2`}
                  autoComplete="email"
                  required
                />
              </label>
              <label className="block text-xs font-bold text-slate-700">
                Teléfono
                <input
                  type="tel"
                  value={telefono}
                  onChange={(event) => setTelefono(event.target.value)}
                  className={`${inputClass} mt-2`}
                  placeholder="Tu teléfono"
                  autoComplete="tel"
                />
              </label>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sky-950 px-6 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-wait disabled:opacity-60"
              >
                {isSubmitting ? "Guardando..." : "Guardar cambios"}
                <Icon name="check" className="h-4 w-4" />
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => {
              logoutCustomer()

              navigate("/", { replace: true })
            }}
            className="mt-5 h-12 w-full rounded-full border border-slate-200 text-sm font-bold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            Cerrar sesión
          </button>
          <Link
            to="/productos"
            className="mt-5 block text-center text-sm font-bold text-sky-700 hover:text-sky-950"
          >
            Volver a productos
          </Link>
        </>
      )}
    </AccountShell>
  )
}
