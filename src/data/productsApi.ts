import productPlaceholder from "../assets/product-placeholder.svg"

import { API_BASE_URL } from "./api"

import type { Product } from "./content"

const API_ORIGIN = new URL(API_BASE_URL).origin

interface RawProductPage {
  data: unknown[]

  current_page: number

  last_page: number

  total: number

  isPaginated: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

async function getProductPage(
  page: number,

  signal: AbortSignal,
): Promise<RawProductPage> {
  const url = new URL(`${API_BASE_URL}/productos`)
  url.searchParams.set("page", String(page))
  url.searchParams.set("per_page", "8")

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal,
  })

  if (!response.ok) {
    throw new Error(`La API respondió con el estado ${response.status}.`)
  }

  const payload: unknown = await response.json()
  const pageData =
    isRecord(payload) && isRecord(payload.data) ? payload.data : payload

  if (isRecord(payload) && Array.isArray(payload.data)) {
    return {
      data: payload.data,
      current_page: 1,
      last_page: 1,
      total: payload.data.length,
      isPaginated: false,
    }
  }

  if (!isRecord(pageData) || !Array.isArray(pageData.data)) {
    throw new Error(
      "La respuesta de productos de la API tiene un formato inválido.",
    )
  }

  const currentPage = Number(pageData.current_page)
  const lastPage = Number(pageData.last_page)
  const total = Number(pageData.total)

  if (
    !Number.isInteger(currentPage) ||
    currentPage < 1 ||
    !Number.isInteger(lastPage) ||
    lastPage < currentPage ||
    !Number.isInteger(total) ||
    total < pageData.data.length
  ) {
    throw new Error(
      "La respuesta de productos no incluye metadatos de paginación válidos.",
    )
  }

  return {
    data: pageData.data,
    current_page: currentPage,
    last_page: lastPage,
    total,
    isPaginated: true,
  }
}

function getImageUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return value.flatMap((image) => {
    if (!isRecord(image) || typeof image.imagen_url !== "string") return []

    const url = image.imagen_url.trim()

    return url ? [new URL(url, `${API_ORIGIN}/`).href] : []
  })
}

function mapProduct(value: unknown): Product {
  if (!isRecord(value)) {
    throw new Error("La API devolvió un producto inválido.")
  }

  const id = Number(value.id)

  const price = Number(value.precio_actual)

  const stock = Number(value.stock_actual)

  if (
    !Number.isInteger(id) ||
    typeof value.nombre !== "string" ||
    !Number.isFinite(price) ||
    !Number.isFinite(stock)
  ) {
    throw new Error("La API devolvió un producto con datos incompletos.")
  }

  const images = getImageUrls(value.imagenes)

  return {
    id,

    code: String(value.codigo ?? value.sku ?? id),

    name: value.nombre,

    category:
      typeof value.categoria === "string" && value.categoria.trim()
        ? value.categoria
        : "Otros",

    price,

    image: images[0] ?? productPlaceholder,

    images: images.length > 0 ? images : [productPlaceholder],

    tag: typeof value.tag === "string" ? value.tag : undefined,

    stock,

    colors: Array.isArray(value.colores)
      ? value.colores.filter(
          (color): color is string => typeof color === "string",
        )
      : [],

    description: typeof value.descripcion === "string" ? value.descripcion : "",

    features: Array.isArray(value.caracteristicas)
      ? value.caracteristicas.filter(
          (feature): feature is string => typeof feature === "string",
        )
      : [],
  }
}

export interface ProductPageResult {
  products: Product[]
  currentPage: number
  lastPage: number
  totalCount: number
  isPaginated: boolean
}

export async function fetchProductsPage(
  page: number,
  signal: AbortSignal,
): Promise<ProductPageResult> {
  const result = await getProductPage(page, signal)

  return {
    products: result.data.map(mapProduct),
    currentPage: result.current_page,
    lastPage: result.last_page,
    totalCount: result.total,
    isPaginated: result.isPaginated,
  }
}
