import { useEffect, useRef } from "react"
import Icon from "./Icon"
import { CHECKOUT_SERVICE_FEE } from "../data/checkout"
import type { Product } from "../data/content"

interface BuyNowModalProps {
  product: Product

  quantity: number

  formatPrice: (price: number) => string

  onClose: () => void

  onContinue: () => void
}

export default function BuyNowModal({
  product,

  quantity,

  formatPrice,

  onClose,

  onContinue,
}: BuyNowModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    document.body.style.overflow = "hidden"

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }

    window.addEventListener("keydown", handleKeyDown)

    closeButtonRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow

      window.removeEventListener("keydown", handleKeyDown)

      previousFocus?.focus()
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-sky-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Cerrar compra"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="buy-now-title"
        onKeyDown={(event) => {
          if (event.key !== "Tab" || !dialogRef.current) return

          const focusable = Array.from(
            dialogRef.current.querySelectorAll<HTMLElement>(
              "button:not([disabled])",
            ),
          )

          const first = focusable[0]

          const last = focusable[focusable.length - 1]

          if (event.shiftKey && first && event.target === first) {
            event.preventDefault()

            last?.focus()
          } else if (!event.shiftKey && last && event.target === last) {
            event.preventDefault()

            first?.focus()
          }
        }}
        className="relative z-10 w-full max-w-lg rounded-[2rem] bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="section-kicker">Compra rápida</p>
            <h2
              id="buy-now-title"
              className="mt-1 text-2xl font-extrabold tracking-tight text-sky-950"
            >
              Continuar a la compra
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-50 text-sky-950 transition hover:bg-sky-100"
            aria-label="Cerrar compra"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 flex items-center gap-4 rounded-2xl bg-sky-50 p-4">
          <img
            src={product.image}
            alt=""
            className="h-16 w-16 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-bold text-sky-950">
              {product.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {quantity} {quantity === 1 ? "unidad" : "unidades"}
            </p>
          </div>
          <p className="shrink-0 text-sm font-extrabold text-sky-950">
            {formatPrice(product.price * quantity)}
          </p>
        </div>

        <p className="mt-5 text-sm leading-6 text-slate-600">
          Agregaremos este producto al carrito. En la página de compra verás el
          total de todos tus productos y el cargo de servicio de{" "}
          {formatPrice(CHECKOUT_SERVICE_FEE)} por pedido.
        </p>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-full border border-sky-200 px-5 text-sm font-bold text-sky-950 transition hover:bg-sky-50"
          >
            Seguir mirando
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-sky-950 px-5 text-sm font-bold text-white transition hover:bg-sky-800"
          >
            Ir a la compra <Icon name="arrow" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
