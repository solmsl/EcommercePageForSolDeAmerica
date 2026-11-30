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

export interface CustomerOrderHistoryItem extends CustomerOrder {
  id: number | string
  paymentMethod: string
  deliveryMethod: string
  createdAt: string | null
  products: {
    id: number | string
    name: string
    quantity: number
    unitPrice: number
  }[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function readNumber(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN

  return Number.isFinite(parsed) ? parsed : null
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

function parseOrderHistoryItem(value: unknown): CustomerOrderHistoryItem {
  if (!isRecord(value) || typeof value.codigo_referencia !== "string") {
    throw new Error("Un pedido de la respuesta no tiene un código válido.")
  }

  if (typeof value.estado !== "string") {
    throw new Error(
      `El pedido ${value.codigo_referencia} no tiene un estado válido.`,
    )
  }

  const total = readNumber(value.total_calculado)
  if (total === null) {
    throw new Error(
      `El pedido ${value.codigo_referencia} no tiene un total válido.`,
    )
  }

  const rawProducts = value.productos ?? []
  if (!Array.isArray(rawProducts)) {
    throw new Error(
      `Los productos del pedido ${value.codigo_referencia} no tienen un formato válido.`,
    )
  }

  const products = rawProducts.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(
        `Un producto del pedido ${value.codigo_referencia} no tiene un formato válido.`,
      )
    }

    const pivot = isRecord(item.pivot) ? item.pivot : {}
    const quantity = readNumber(pivot.cantidad)
    const unitPrice = readNumber(pivot.precio_unitario)
    const id =
      typeof item.id === "number" || typeof item.id === "string"
        ? item.id
        : index
    const name =
      typeof item.nombre === "string"
        ? item.nombre
        : typeof item.name === "string"
          ? item.name
          : `Producto ${String(id)}`

    return {
      id,
      name,
      quantity: quantity ?? 1,
      unitPrice: unitPrice ?? 0,
    }
  })

  return {
    id:
      typeof value.id === "number" || typeof value.id === "string"
        ? value.id
        : value.codigo_referencia,
    referenceCode: value.codigo_referencia,
    status: value.estado,
    total,
    paymentMethod:
      typeof value.tipo_pago === "string" ? value.tipo_pago : "No especificado",
    deliveryMethod:
      typeof value.lugar_compra === "string"
        ? value.lugar_compra
        : "No especificado",
    createdAt: typeof value.created_at === "string" ? value.created_at : null,
    products,
  }
}

export async function createCustomerOrder(
  input: CustomerOrderInput,
): Promise<CustomerOrder> {
  const token = getCustomerAccessToken()
  if (!token) {
    throw new Error("Iniciá sesión para registrar un pedido.")
  }

  const headers: HeadersInit = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  }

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

export async function getCustomerOrders(): Promise<CustomerOrderHistoryItem[]> {
  const token = getCustomerAccessToken()
  if (!token) {
    throw new Error("Iniciá sesión para consultar tus pedidos.")
  }

  const response = await fetch(`${API_BASE_URL}/mis-pedidos`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    if (response.status === 404) {
      throw new Error(
        "El historial necesita que Laravel agregue el endpoint autenticado GET /mis-pedidos.",
      )
    }

    throw new Error("La API devolvió una respuesta que no se pudo leer.")
  }

  if (!response.ok) {
    throw new Error(
      getApiMessage(payload) ??
        `No se pudieron cargar tus pedidos (HTTP ${response.status}).`,
    )
  }

  const data = isRecord(payload) ? payload.data : undefined
  const items = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.data)
      ? data.data
      : null

  if (!items) {
    throw new Error("La API no devolvió una lista de pedidos válida.")
  }

  return items.map(parseOrderHistoryItem)
}
