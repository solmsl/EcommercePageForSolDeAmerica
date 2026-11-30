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
import {
  getCustomerOrders,
  type CustomerOrderHistoryItem,
} from "../data/ordersApi"

function formatPrice(price: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(price)
}

function formatOrderDate(value: string | null) {
  if (!value) return "Fecha no disponible"

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Fecha no disponible"

  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function getOrderStatusLabel(status: string) {
  const normalized = status.trim().toLowerCase()
  const labels: Record<string, string> = {
    pendiente: "Pendiente",
    pending: "Pendiente",
    entregado: "Entregado",
    delivered: "Entregado",
    comprado: "Comprado",
    pagado: "Comprado",
    paid: "Comprado",
    rechazado: "Rechazado",
    rejected: "Rechazado",
    cancelado: "Cancelado",
    cancelled: "Cancelado",
    canceled: "Cancelado",
  }

  return labels[normalized] ?? status
}

function getOrderStatusClass(status: string) {
  const normalized = status.trim().toLowerCase()
  if (
    ["entregado", "delivered", "comprado", "pagado", "paid"].includes(
      normalized,
    )
  ) {
    return "bg-emerald-100 text-emerald-800"
  }
  if (
    ["rechazado", "rejected", "cancelado", "cancelled", "canceled"].includes(
      normalized,
    )
  ) {
    return "bg-rose-100 text-rose-800"
  }
  if (["pendiente", "pending"].includes(normalized)) {
    return "bg-amber-100 text-amber-800"
  }
  return "bg-slate-100 text-slate-700"
}

export default function Perfil() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState<CustomerUser | null>(null)

  const [name, setName] = useState("")

  const [email, setEmail] = useState("")

  const [telefono, setTelefono] = useState("")

  const [isLoading, setIsLoading] = useState(true)

  const [isSubmitting, setIsSubmitting] = useState(false)

  const [notice, setNotice] = useState("")

  const [orders, setOrders] = useState<CustomerOrderHistoryItem[]>([])

  const [isOrdersLoading, setIsOrdersLoading] = useState(true)

  const [ordersError, setOrdersError] = useState("")

  const [ordersRequest, setOrdersRequest] = useState(0)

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

  useEffect(() => {
    let active = true

    setIsOrdersLoading(true)
    setOrdersError("")

    getCustomerOrders()
      .then((loadedOrders) => {
        if (active) setOrders(loadedOrders)
      })
      .catch((error: unknown) => {
        if (!active) return

        setOrdersError(
          error instanceof Error
            ? error.message
            : "No pudimos cargar tus pedidos.",
        )
      })
      .finally(() => {
        if (active) setIsOrdersLoading(false)
      })

    return () => {
      active = false
    }
  }, [ordersRequest])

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

          <section
            className="mt-10 border-t border-sky-100 pt-8"
            aria-labelledby="customer-orders-title"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-[0.16em] text-sky-500 uppercase">
                  Historial
                </p>
                <h2
                  id="customer-orders-title"
                  className="mt-1 text-xl font-extrabold text-sky-950"
                >
                  Mis pedidos
                </h2>
              </div>
              {!isOrdersLoading && (
                <button
                  type="button"
                  onClick={() => setOrdersRequest((request) => request + 1)}
                  className="text-xs font-bold text-sky-700 hover:text-sky-950"
                >
                  Actualizar
                </button>
              )}
            </div>

            {isOrdersLoading ? (
              <p className="mt-5 text-sm text-slate-500" role="status">
                Cargando tus pedidos...
              </p>
            ) : ordersError ? (
              <p
                className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
                role="alert"
              >
                {ordersError}
              </p>
            ) : orders.length === 0 ? (
              <p className="mt-5 rounded-2xl bg-sky-50 p-4 text-sm leading-6 text-slate-600">
                Todavía no tenés pedidos registrados.
              </p>
            ) : (
              <ul className="mt-5 space-y-4">
                {orders.map((order) => (
                  <li
                    key={order.id}
                    className="rounded-2xl border border-sky-100 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-extrabold text-sky-950">
                          Pedido {order.referenceCode}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatOrderDate(order.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${getOrderStatusClass(order.status)}`}
                      >
                        {getOrderStatusLabel(order.status)}
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                      {order.products.map((product, index) => (
                        <li
                          key={`${product.id}-${index}`}
                          className="flex justify-between gap-3 text-xs"
                        >
                          <span className="text-slate-600">
                            {product.name} × {product.quantity}
                          </span>
                          <span className="shrink-0 font-semibold text-sky-950">
                            {formatPrice(product.unitPrice * product.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
                      <p className="text-slate-600">
                        Pago:{" "}
                        <span className="font-semibold text-sky-950">
                          {order.paymentMethod}
                        </span>
                      </p>
                      <p className="text-slate-600">
                        Entrega:{" "}
                        <span className="font-semibold text-sky-950">
                          {order.deliveryMethod}
                        </span>
                      </p>
                    </div>

                    <div className="mt-4 flex justify-between gap-3 border-t border-sky-100 pt-4 text-sm font-extrabold text-sky-950">
                      <span>Total</span>
                      <span>{formatPrice(order.total)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {profile ? (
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
          ) : (
            <Link
              to="/iniciar-sesion"
              state={{ returnTo: "/perfil" }}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-sky-950 text-sm font-bold text-white transition hover:bg-sky-800"
            >
              Iniciar sesión para ver tu perfil
            </Link>
          )}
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
