import { API_BASE_URL } from "./api"

import { getCustomerAccessToken } from "./authApi"

export interface CustomerOrderProduct {
  id: number
  quantity: number
}

export interface CustomerOrderInput {
  paymentMethod: string

  deliveryMethod: string

  products: CustomerOrderProduct[]
}

export interface CustomerOrder {
  referenceCode: string

  status: string

  total: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function getApiMessage(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  if (isRecord(payload.errors)) {
    for (const errors of Object.values(payload.errors)) {
      if (Array.isArray(errors)) {
        const firstMessage = errors.find(
          (message): message is string => typeof message === "string",
        )

        if (firstMessage) return firstMessage
      }
    }
  }

  return typeof payload.message === "string" ? payload.message : undefined
}

export async function createCustomerOrder(
  input: CustomerOrderInput,
): Promise<CustomerOrder> {
  const token = getCustomerAccessToken()

  const headers: HeadersInit = {
    Accept: "application/json",

    "Content-Type": "application/json",
  }

  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE_URL}/pedidos`, {
    method: "POST",

    headers,

    body: JSON.stringify({
      tipo_pago: input.paymentMethod,

      lugar_compra: input.deliveryMethod,

      productos: input.products.map(({ id, quantity }) => ({
        id,

        cantidad: quantity,
      })),
    }),
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error("La API devolvió una respuesta que no se pudo leer.")
  }

  if (!response.ok) {
    throw new Error(
      getApiMessage(payload) ??
        `No se pudo registrar el pedido (HTTP ${response.status}).`,
    )
  }

  const data = isRecord(payload) ? payload.data : undefined

  if (!isRecord(data) || typeof data.codigo_referencia !== "string") {
    throw new Error(
      "La API respondió sin el código del pedido. Verificá el estado del pedido antes de volver a intentarlo.",
    )
  }

  const total =
    typeof data.total_calculado === "number"
      ? data.total_calculado
      : typeof data.total_calculado === "string"
        ? Number(data.total_calculado)
        : Number.NaN

  if (!Number.isFinite(total) || total < 0) {
    throw new Error(
      "La API respondió sin un total válido para el pedido. Verificá el estado del pedido antes de volver a intentarlo.",
    )
  }

  return {
    referenceCode: data.codigo_referencia,

    status: typeof data.estado === "string" ? data.estado : "pendiente",

    total,
  }
}
