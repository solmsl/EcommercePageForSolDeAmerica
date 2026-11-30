import productPlaceholder from "../assets/product-placeholder.svg"

import { API_BASE_URL } from "./api"

import type { Product } from "./content"

const API_ORIGIN = new URL(API_BASE_URL).origin

interface RawProductPage {
  data: unknown[]

  current_page: number

  last_page: number

  total: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

async function getProductPage(
  page: number,

  signal: AbortSignal,
): Promise<RawProductPage> {
  const response = await fetch(`${API_BASE_URL}/productos?page=${page}`, {
    headers: {
      Accept: "application/json",
    },
    signal,
  })

  if (!response.ok) {
    throw new Error(`La API respondió con el estado ${response.status}.`)
  }

  const payload: unknown = await response.json()
  const pageData =
    isRecord(payload) &&
    isRecord(payload.data) &&
    Array.isArray(payload.data.data)
      ? payload.data
      : payload

  if (!isRecord(pageData) || !Array.isArray(pageData.data)) {
    throw new Error(
      "La respuesta de productos de la API tiene un formato inválido.",
    )
  }

  const currentPage =
    Number.isInteger(pageData.current_page) && Number(pageData.current_page) > 0
      ? Number(pageData.current_page)
      : page
  const lastPage =
    Number.isInteger(pageData.last_page) && Number(pageData.last_page) > 0
      ? Number(pageData.last_page)
      : currentPage
  const total =
    Number.isInteger(pageData.total) && Number(pageData.total) >= 0
      ? Number(pageData.total)
      : pageData.data.length

  return {
    data: pageData.data,
    current_page: currentPage,
    last_page: lastPage,
    total,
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
  }
}

export async function fetchProducts(signal: AbortSignal): Promise<Product[]> {
  const firstPage = await getProductPage(1, signal)

  if (firstPage.last_page > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: firstPage.last_page - 1 }, (_, index) =>
        getProductPage(index + 2, signal),
      ),
    )

    const allProducts = [firstPage, ...remainingPages].flatMap((page) =>
      page.data.map(mapProduct),
    )

    return [
      ...new Map(allProducts.map((product) => [product.id, product])).values(),
    ]
  }

  return firstPage.data.map(mapProduct)
}
