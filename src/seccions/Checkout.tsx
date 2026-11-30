import { useMemo, useState } from "react"

import { Link } from "react-router"

import Icon from "../components/Icon"
import { createCustomerOrder, type CustomerOrder } from "../data/ordersApi"
import type { Product } from "../data/content"

const wallets = [
  { name: "Cuenta DNI", mark: "DNI", className: "bg-sky-100 text-sky-800" },

  { name: "Naranja X", mark: "NX", className: "bg-orange-100 text-orange-700" },

  { name: "Brubank", mark: "b", className: "bg-violet-100 text-violet-800" },

  { name: "Ualá", mark: "U", className: "bg-fuchsia-100 text-fuchsia-800" },

  { name: "MODO", mark: "M", className: "bg-indigo-100 text-indigo-800" },

  {
    name: "Personal Pay",

    mark: "P",

    className: "bg-cyan-100 text-cyan-800",
  },
]

interface CheckoutPageProps {
  products: Product[]
  isLoading: boolean
  hasError: boolean
  formatPrice: (price: number) => string
  onCoordinateShipping: () => void
  onOrderCreated: () => void
}

interface CheckoutOrderLine {
  product: Product
  quantity: number
}

export default function CheckoutPage({
  products,

  isLoading,

  hasError,

  formatPrice,

  onCoordinateShipping,
  onOrderCreated,
}: CheckoutPageProps) {
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "shipping">(
    "pickup",
  )

  const [walletsOpen, setWalletsOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [orderConfirmation, setOrderConfirmation] =
    useState<CustomerOrder | null>(null)

  const orderLines = useMemo(() => {
    const lines = new Map<number, CheckoutOrderLine>()

    for (const product of products) {
      const line = lines.get(product.id)

      if (line) {
        line.quantity += 1
      } else {
        lines.set(product.id, { product, quantity: 1 })
      }
    }

    return [...lines.values()]
  }, [products])

  const subtotal = products.reduce((sum, product) => sum + product.price, 0)

  async function handleCreateOrder() {
    if (!paymentMethod || isSubmitting) return

    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const order = await createCustomerOrder({
        paymentMethod,
        deliveryMethod:
          deliveryMethod === "pickup"
            ? "Retiro en el local"
            : "Envío a coordinar por WhatsApp",
        products: orderLines.map(({ product, quantity }) => ({
          id: product.id,
          quantity,
        })),
      })

      setOrderConfirmation(order)
      onOrderCreated()
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el pedido. Intentá nuevamente.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <section
        className="grid min-h-[60vh] place-items-center px-5 py-20 text-center text-slate-500"
        role="status"
      >
        Cargando tu carrito...
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="grid min-h-[60vh] place-items-center px-5 py-20 text-center">
        <div>
          <p className="section-kicker">No pudimos cargar el catálogo</p>
          <h1 className="section-title">No se puede preparar la compra.</h1>
          <Link
            to="/productos"
            className="mt-8 inline-flex h-12 items-center rounded-full bg-sky-950 px-6 text-sm font-bold text-white"
          >
            Volver a productos
          </Link>
        </div>
      </section>
    )
  }

  if (orderConfirmation) {
    return (
      <section className="grid min-h-[60vh] place-items-center px-5 py-16">
        <div className="w-full max-w-xl rounded-3xl border border-sky-100 bg-white p-6 text-center shadow-sm sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl font-black text-emerald-800">
            ✓
          </span>
          <p className="section-kicker mt-6">Pedido registrado</p>
          <h1 className="section-title">Gracias por tu pedido.</h1>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Tu pedido quedó registrado como pendiente. No se realizó ningún
            cobro; coordiná el pago y, si corresponde, el envío con el local.
          </p>
          <dl className="mt-7 space-y-3 rounded-2xl bg-sky-50 p-5 text-left text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">Código del pedido</dt>
              <dd className="font-bold text-sky-950">
                {orderConfirmation.referenceCode}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">Total registrado</dt>
              <dd className="font-bold text-sky-950">
                {formatPrice(orderConfirmation.total)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">Estado</dt>
              <dd className="font-bold capitalize text-amber-700">
                {orderConfirmation.status}
              </dd>
            </div>
          </dl>
          <Link
            to="/productos"
            className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-sky-950 px-6 text-sm font-bold text-white"
          >
            Volver a productos <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    )
  }

  if (products.length === 0) {
    return (
      <section className="grid min-h-[60vh] place-items-center px-5 py-20 text-center">
        <div>
          <p className="section-kicker">Tu carrito está vacío</p>
          <h1 className="section-title">Agregá productos para continuar.</h1>
          <Link
            to="/productos"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-sky-950 px-6 text-sm font-bold text-white"
          >
            Ver productos <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="min-h-[70vh] bg-white px-5 py-12 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-6xl">
        <nav
          className="mb-8 flex items-center gap-2 text-xs font-semibold text-slate-500"
          aria-label="Ruta de navegación"
        >
          <Link to="/" className="transition hover:text-sky-600">
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/productos" className="transition hover:text-sky-600">
            Productos
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-sky-950">Compra</span>
        </nav>

        <div className="mb-8">
          <p className="section-kicker">Un último paso</p>
          <h1 className="section-title">Revisá tu compra</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
            Confirmá los productos, el método de entrega y el total antes de
            continuar.
          </p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-8">
            <section
              className="rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-7"
              aria-labelledby="checkout-products-title"
            >
              <h2
                id="checkout-products-title"
                className="text-lg font-extrabold text-sky-950"
              >
                Productos
              </h2>
              <ul className="mt-5 divide-y divide-sky-100">
                {orderLines.map(({ product, quantity }) => (
                  <li
                    key={product.id}
                    className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <img
                      src={product.image}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/productos/${product.id}`}
                        className="line-clamp-2 text-sm font-bold text-sky-950 hover:text-sky-700"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">
                        {quantity} {quantity === 1 ? "unidad" : "unidades"} ·{" "}
                        {formatPrice(product.price)} c/u
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-sky-950">
                      {formatPrice(product.price * quantity)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section
              className="rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-7"
              aria-labelledby="delivery-title"
            >
              <h2
                id="delivery-title"
                className="text-lg font-extrabold text-sky-950"
              >
                Entrega
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    deliveryMethod === "pickup"
                      ? "border-sky-500 bg-sky-50"
                      : "border-sky-100 hover:border-sky-300"
                  }`}
                >
                  <span className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="delivery"
                      value="pickup"
                      checked={deliveryMethod === "pickup"}
                      onChange={() => setDeliveryMethod("pickup")}
                      className="mt-1 accent-sky-800"
                    />
                    <span>
                      <span className="block text-sm font-bold text-sky-950">
                        Retiro en el local
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">
                        Calle 115 1736, Berazategui Oeste.
                      </span>
                    </span>
                  </span>
                </label>
                <label
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    deliveryMethod === "shipping"
                      ? "border-sky-500 bg-sky-50"
                      : "border-sky-100 hover:border-sky-300"
                  }`}
                >
                  <span className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="delivery"
                      value="shipping"
                      checked={deliveryMethod === "shipping"}
                      onChange={() => setDeliveryMethod("shipping")}
                      className="mt-1 accent-sky-800"
                    />
                    <span>
                      <span className="block text-sm font-bold text-sky-950">
                        Envío a coordinar
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">
                        Consultá disponibilidad y costo por WhatsApp.
                      </span>
                    </span>
                  </span>
                </label>
              </div>
              {deliveryMethod === "shipping" && (
                <button
                  type="button"
                  onClick={onCoordinateShipping}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-white transition hover:bg-[#1fb957]"
                >
                  <Icon
                    name="whatsapp"
                    className="h-4 w-4 fill-current stroke-none"
                  />
                  Coordinar envío por WhatsApp
                </button>
              )}
            </section>

            <section
              className="rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-7"
              aria-labelledby="payment-title"
            >
              <h2
                id="payment-title"
                className="text-lg font-extrabold text-sky-950"
              >
                Métodos de pago
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={paymentMethod === "Tarjeta de crédito o débito"}
                  onClick={() =>
                    setPaymentMethod("Tarjeta de crédito o débito")
                  }
                  className={`flex min-h-20 items-center gap-3 rounded-2xl border p-4 text-left transition ${
                    paymentMethod === "Tarjeta de crédito o débito"
                      ? "border-sky-500 bg-sky-50"
                      : "border-sky-100 hover:border-sky-300"
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-xs font-black text-sky-800">
                    TC
                  </span>
                  <span className="text-sm font-bold text-sky-950">
                    Tarjeta de crédito o débito
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={paymentMethod === "Mercado Pago"}
                  onClick={() => setPaymentMethod("Mercado Pago")}
                  className={`flex min-h-20 items-center gap-3 rounded-2xl border p-4 text-left transition ${
                    paymentMethod === "Mercado Pago"
                      ? "border-sky-500 bg-sky-50"
                      : "border-sky-100 hover:border-sky-300"
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-xs font-black text-sky-800">
                    MP
                  </span>
                  <span className="text-sm font-bold text-sky-950">
                    Mercado Pago
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setWalletsOpen((open) => !open)}
                aria-expanded={walletsOpen}
                aria-controls="checkout-wallets"
                className="mt-3 flex min-h-16 w-full items-center justify-between rounded-2xl border border-sky-100 p-4 text-left transition hover:border-sky-300 hover:bg-sky-50"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-sm font-black text-emerald-800">
                    $
                  </span>
                  <span className="text-sm font-bold text-sky-950">
                    Otras billeteras virtuales
                  </span>
                </span>
                <Icon
                  name="chevron"
                  className={`h-4 w-4 text-sky-700 transition ${
                    walletsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {walletsOpen && (
                <div
                  id="checkout-wallets"
                  className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-sky-50 p-3 sm:grid-cols-3"
                >
                  {wallets.map((wallet) => (
                    <button
                      key={wallet.name}
                      type="button"
                      aria-pressed={paymentMethod === wallet.name}
                      onClick={() => setPaymentMethod(wallet.name)}
                      className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border bg-white p-3 transition ${
                        paymentMethod === wallet.name
                          ? "border-sky-500 ring-2 ring-sky-100"
                          : "border-transparent hover:border-sky-200"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`grid h-9 w-9 place-items-center rounded-full text-xs font-black ${wallet.className}`}
                      >
                        {wallet.mark}
                      </span>
                      <span className="text-xs font-bold text-sky-950">
                        {wallet.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
                La opción indica cómo preferís coordinar el pago. Este
                formulario registra un pedido pendiente, pero todavía no procesa
                pagos ni realiza cargos.
              </p>
            </section>
          </div>

          <aside className="rounded-3xl bg-sky-50 p-5 sm:p-7 lg:sticky lg:top-28">
            <h2 className="text-lg font-extrabold text-sky-950">
              Resumen de compra
            </h2>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-t border-sky-200 pt-4 font-extrabold text-sky-950">
                <span>Total de productos</span>
                <span className="text-xl">{formatPrice(subtotal)}</span>
              </div>
              <p className="text-xs leading-5 text-slate-500">
                {deliveryMethod === "pickup"
                  ? "Retiro en el local. El envío no está incluido."
                  : "El costo de envío se coordina por WhatsApp y no está incluido."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCreateOrder}
              disabled={!paymentMethod || isSubmitting}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-sky-950 text-sm font-bold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Registrando pedido..." : "Registrar pedido"}
            </button>
            {submitError && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs leading-5 text-red-800"
              >
                {submitError}
              </p>
            )}
            <p className="mt-3 text-center text-xs leading-5 text-slate-500">
              Seleccioná un método para registrar el pedido. No se realizará
              ningún cobro.
            </p>
            <Link
              to="/productos"
              className="mt-5 block text-center text-xs font-bold text-sky-700 hover:text-sky-950"
            >
              Volver a productos
            </Link>
          </aside>
        </div>
      </div>
    </section>
  )
}
