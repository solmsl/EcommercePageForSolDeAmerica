import { Link } from "react-router"

export default function CheckoutAccess() {
  const checkoutState = { returnTo: "/checkout" }

  return (
    <section className="grid min-h-[60vh] place-items-center px-5 py-16">
      <div className="w-full max-w-xl rounded-3xl border border-sky-100 bg-white p-6 text-center shadow-sm sm:p-10">
        <p className="section-kicker">Antes de revisar tu compra</p>
        <h1 className="section-title mt-2">Ingresá a tu cuenta</h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          Para registrar el pedido necesitamos asociarlo a tu usuario. Iniciá
          sesión o creá una cuenta; después volverás directamente al checkout.
        </p>
        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <Link
            to="/iniciar-sesion"
            state={checkoutState}
            className="flex h-12 items-center justify-center rounded-full bg-sky-950 px-5 text-sm font-bold text-white transition hover:bg-sky-800"
          >
            Iniciar sesión
          </Link>
          <Link
            to="/registro"
            state={checkoutState}
            className="flex h-12 items-center justify-center rounded-full border border-sky-200 px-5 text-sm font-bold text-sky-950 transition hover:bg-sky-50"
          >
            Crear una cuenta
          </Link>
        </div>
        <Link
          to="/productos"
          className="mt-6 inline-block text-xs font-bold text-sky-700 hover:text-sky-950"
        >
          Volver a productos
        </Link>
      </div>
    </section>
  )
}
