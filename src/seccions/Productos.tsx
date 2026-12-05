import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router"
import Icon from "../components/Icon"
import type { Product } from "../data/content"

const PRODUCTS_PER_PAGE = 8

interface SearchSuggestion {
  label: string
  kind: "Categoría" | "Producto"
  score: number
}

function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

function getEditDistance(first: string, second: string, limit: number) {
  if (Math.abs(first.length - second.length) > limit) return limit + 1

  let previousRow = Array.from(
    { length: second.length + 1 },
    (_, index) => index,
  )

  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    const currentRow = [firstIndex]
    let minimumInRow = firstIndex

    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      const substitutionCost =
        first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1
      const distance = Math.min(
        previousRow[secondIndex] + 1,
        currentRow[secondIndex - 1] + 1,
        previousRow[secondIndex - 1] + substitutionCost,
      )

      currentRow.push(distance)
      minimumInRow = Math.min(minimumInRow, distance)
    }

    if (minimumInRow > limit) return limit + 1
    previousRow = currentRow
  }

  return previousRow[second.length]
}

function searchWordMatches(queryWord: string, productWord: string) {
  if (productWord.includes(queryWord)) return true
  if (queryWord.length < 4) return false

  const maxDistance = queryWord.length >= 10 ? 2 : 1
  return getEditDistance(queryWord, productWord, maxDistance) <= maxDistance
}

function getSuggestionScore(query: string, candidate: string) {
  const queryWords = normalizeSearchText(query)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  const candidateWords = normalizeSearchText(candidate)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

  let score = 0

  for (const queryWord of queryWords) {
    const bestMatch = candidateWords.reduce<number | null>(
      (bestScore, candidateWord) => {
        let wordScore: number | null = null

        if (candidateWord.startsWith(queryWord)) {
          wordScore = 0
        } else if (candidateWord.includes(queryWord)) {
          wordScore = 1
        } else if (searchWordMatches(queryWord, candidateWord)) {
          wordScore = 2
        }

        return wordScore !== null &&
          (bestScore === null || wordScore < bestScore)
          ? wordScore
          : bestScore
      },
      null,
    )

    if (bestMatch === null) return null
    score += bestMatch
  }

  return score
}

interface ProductosProps {
  products: Product[]
  isLoading: boolean
  hasError: boolean
  totalProductCount: number
  isProgressivePaginationSupported: boolean | null
  isCatalogComplete: boolean
  isLoadingMoreProducts: boolean
  isCompletingCatalog: boolean
  loadMoreError: string | null
  onEnsureCatalog: () => void
  onLoadMoreProducts: (targetCount: number | null) => Promise<boolean>
  onAddToCart: (productId: number) => void
  onBuyNow: (productId: number) => void
  formatPrice: (price: number) => string
}

export default function ProductosSection({
  products,
  isLoading,
  hasError,
  totalProductCount,
  isProgressivePaginationSupported,
  isCatalogComplete,
  isLoadingMoreProducts,
  isCompletingCatalog,
  loadMoreError,
  onEnsureCatalog,
  onLoadMoreProducts,
  onAddToCart,
  onBuyNow,
  formatPrice,
}: ProductosProps) {
  const [search, setSearch] = useState("")
  const [searchSuggestionsOpen, setSearchSuggestionsOpen] = useState(false)
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1)
  const [category, setCategory] = useState("Todos")
  const [sort, setSort] = useState("destacados")
  const [visibleCount, setVisibleCount] = useState(PRODUCTS_PER_PAGE)
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false)
  const mobileCategoriesTriggerRef = useRef<HTMLButtonElement>(null)
  const mobileCategoriesCloseRef = useRef<HTMLButtonElement>(null)

  const categories = useMemo(
    () => ["Todos", ...new Set(products.map((product) => product.category))],
    [products],
  )

  const searchSuggestions = useMemo(() => {
    if (search.trim().length < 2) return []

    const candidates = [
      ...categories
        .filter((item) => item !== "Todos")
        .map((label) => ({ label, kind: "Categoría" as const })),
      ...products.map((product) => ({
        label: product.name,
        kind: "Producto" as const,
      })),
    ]
    const suggestionsByLabel = new Map<string, SearchSuggestion>()

    for (const candidate of candidates) {
      const score = getSuggestionScore(search, candidate.label)
      if (score === null) continue

      const key = normalizeSearchText(candidate.label)
      const existing = suggestionsByLabel.get(key)
      if (!existing || score < existing.score) {
        suggestionsByLabel.set(key, { ...candidate, score })
      }
    }

    return [...suggestionsByLabel.values()]
      .sort(
        (first, second) =>
          first.score - second.score ||
          first.kind.localeCompare(second.kind) ||
          first.label.localeCompare(second.label),
      )
      .slice(0, 5)
  }, [categories, products, search])

  const visibleSearchSuggestions =
    searchSuggestionsOpen && search.trim().length >= 2 ? searchSuggestions : []

  const filteredProducts = useMemo(() => {
    const matches = products.filter((product) => {
      const queryWords = normalizeSearchText(search)
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
      const productWords = normalizeSearchText(
        [product.name, product.category, product.tag].filter(Boolean).join(" "),
      )
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
      const matchesSearch = queryWords.every((queryWord) =>
        productWords.some((productWord) =>
          searchWordMatches(queryWord, productWord),
        ),
      )
      const matchesCategory =
        category === "Todos" || product.category === category

      return matchesSearch && matchesCategory
    })

    return [...matches].sort((first, second) => {
      if (sort === "menor-precio") return first.price - second.price
      if (sort === "mayor-precio") return second.price - first.price
      if (sort === "nombre") return first.name.localeCompare(second.name)
      return 0
    })
  }, [category, products, search, sort])

  const visibleProducts = filteredProducts.slice(0, visibleCount)
  const hasActiveFilters =
    Boolean(search.trim()) || category !== "Todos" || sort !== "destacados"
  const canLoadMore =
    visibleProducts.length < filteredProducts.length ||
    (!isCatalogComplete &&
      !hasActiveFilters &&
      visibleProducts.length < totalProductCount) ||
    (Boolean(loadMoreError) && !isCatalogComplete)
  const productCountLabel = isLoading
    ? "Cargando productos..."
    : isCompletingCatalog && hasActiveFilters
      ? "Buscando en todo el catálogo..."
      : hasActiveFilters && !isCatalogComplete
        ? `${filteredProducts.length} resultados cargados hasta ahora`
        : `${
            isCatalogComplete || hasActiveFilters
              ? filteredProducts.length
              : totalProductCount
          } productos`

  useEffect(() => {
    if (!mobileCategoriesOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileCategoriesOpen(false)
    }

    window.addEventListener("keydown", handleKeyDown)
    mobileCategoriesCloseRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
      mobileCategoriesTriggerRef.current?.focus()
    }
  }, [mobileCategoriesOpen])

  const selectCategory = (item: string) => {
    setCategory(item)
    setVisibleCount(PRODUCTS_PER_PAGE)
    setMobileCategoriesOpen(false)
    onEnsureCatalog()
  }

  const selectSearchSuggestion = (suggestion: SearchSuggestion) => {
    setSearch(suggestion.label)
    setVisibleCount(PRODUCTS_PER_PAGE)
    setSearchSuggestionsOpen(false)
    setActiveSuggestionIndex(-1)
    onEnsureCatalog()
  }

  return (
    <section
      id="productos"
      className="min-h-[70vh] scroll-mt-24 bg-white px-5 py-12 lg:px-8 lg:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <nav
          className="mb-8 flex items-center gap-2 text-xs font-semibold text-slate-500"
          aria-label="Ruta de navegación"
        >
          <Link to="/" className="transition hover:text-sky-600">
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-sky-950">Productos</span>
        </nav>

        <div className="rounded-[2rem] bg-sky-50 px-6 py-8 sm:px-10 sm:py-10">
          <div>
            <p className="section-kicker">Nuestra tienda</p>
            <h1 className="section-title">Todos los productos</h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-500">
              Todo lo que necesitás para cuidar tu calzado y proteger tu hogar.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-8">
          <aside
            className="hidden rounded-2xl border border-sky-100 bg-white p-4 shadow-sm lg:sticky lg:top-28 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto"
            aria-label="Filtrar productos por categoría"
          >
            <h2 className="text-xs font-extrabold tracking-[0.12em] text-sky-950 uppercase">
              Categorías
            </h2>
            <div className="mt-3 flex max-h-48 flex-col gap-1 overflow-y-auto overscroll-contain lg:max-h-none">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => selectCategory(item)}
                  className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                    category === item
                      ? "bg-sky-950 text-white"
                      : "text-slate-600 hover:bg-sky-50 hover:text-sky-950"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            {!isCatalogComplete && (
              <button
                type="button"
                onClick={onEnsureCatalog}
                disabled={isLoadingMoreProducts}
                className="mt-3 w-full rounded-xl border border-sky-100 px-3 py-2.5 text-left text-xs font-bold text-sky-700 transition hover:bg-sky-50 disabled:opacity-60"
              >
                {isCompletingCatalog
                  ? "Cargando categorías..."
                  : "Cargar todas las categorías"}
              </button>
            )}
          </aside>

          <div className="min-w-0">
            <div className="rounded-[1.5rem] bg-sky-50 p-5 sm:p-6">
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
                <div className="relative">
                  <Icon
                    name="search"
                    className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-sky-500"
                  />
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value)
                      setVisibleCount(PRODUCTS_PER_PAGE)
                      setSearchSuggestionsOpen(true)
                      setActiveSuggestionIndex(-1)
                      if (event.target.value.trim()) onEnsureCatalog()
                    }}
                    onFocus={() => setSearchSuggestionsOpen(true)}
                    onBlur={() => setSearchSuggestionsOpen(false)}
                    onKeyDown={(event) => {
                      if (
                        event.key === "ArrowDown" &&
                        visibleSearchSuggestions.length > 0
                      ) {
                        event.preventDefault()
                        setActiveSuggestionIndex((index) =>
                          index < visibleSearchSuggestions.length - 1
                            ? index + 1
                            : 0,
                        )
                      } else if (
                        event.key === "ArrowUp" &&
                        visibleSearchSuggestions.length > 0
                      ) {
                        event.preventDefault()
                        setActiveSuggestionIndex((index) =>
                          index <= 0
                            ? visibleSearchSuggestions.length - 1
                            : index - 1,
                        )
                      } else if (
                        event.key === "Enter" &&
                        activeSuggestionIndex >= 0
                      ) {
                        const suggestion =
                          visibleSearchSuggestions[activeSuggestionIndex]
                        if (suggestion) {
                          event.preventDefault()
                          selectSearchSuggestion(suggestion)
                        }
                      } else if (event.key === "Escape") {
                        setSearchSuggestionsOpen(false)
                        setActiveSuggestionIndex(-1)
                      }
                    }}
                    placeholder="Buscar por nombre o categoría..."
                    className="h-13 w-full rounded-2xl border border-sky-100 bg-white pr-4 pl-12 text-sm font-medium text-sky-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                    aria-label="Buscar productos"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={visibleSearchSuggestions.length > 0}
                    aria-controls="product-search-suggestions"
                    aria-activedescendant={
                      activeSuggestionIndex >= 0
                        ? `product-search-suggestion-${activeSuggestionIndex}`
                        : undefined
                    }
                  />
                  {visibleSearchSuggestions.length > 0 && (
                    <ul
                      id="product-search-suggestions"
                      role="listbox"
                      aria-label="Sugerencias de búsqueda"
                      className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-sky-100 bg-white py-2 shadow-xl"
                    >
                      {visibleSearchSuggestions.map((suggestion, index) => (
                        <li
                          key={`${suggestion.kind}-${suggestion.label}`}
                          id={`product-search-suggestion-${index}`}
                          role="option"
                          aria-selected={activeSuggestionIndex === index}
                          onMouseDown={(event) => event.preventDefault()}
                          onMouseEnter={() => setActiveSuggestionIndex(index)}
                          onClick={() => selectSearchSuggestion(suggestion)}
                          className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-sm ${
                            activeSuggestionIndex === index
                              ? "bg-sky-50"
                              : "hover:bg-sky-50"
                          }`}
                        >
                          <span className="font-semibold text-sky-950">
                            {suggestion.label}
                          </span>
                          <span className="shrink-0 text-xs text-slate-500">
                            {suggestion.kind}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <label className="relative">
                  <span className="sr-only">Ordenar productos</span>
                  <select
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value)
                      setVisibleCount(PRODUCTS_PER_PAGE)
                      onEnsureCatalog()
                    }}
                    className="h-13 w-full appearance-none rounded-2xl border border-sky-100 bg-white px-4 pr-10 text-sm font-bold text-sky-950 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                  >
                    <option value="destacados">Ordenar: destacados</option>
                    <option value="menor-precio">Menor precio</option>
                    <option value="mayor-precio">Mayor precio</option>
                    <option value="nombre">Nombre A–Z</option>
                  </select>
                  <Icon
                    name="chevron"
                    className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-sky-700"
                  />
                </label>
              </div>
            </div>

            <button
              ref={mobileCategoriesTriggerRef}
              type="button"
              onClick={() => {
                setMobileCategoriesOpen(true)
                onEnsureCatalog()
              }}
              className="mt-3 flex h-12 w-full items-center justify-between rounded-xl border border-sky-100 bg-white px-4 text-sm font-bold text-sky-950 transition hover:border-sky-300 lg:hidden"
              aria-haspopup="dialog"
              aria-expanded={mobileCategoriesOpen}
            >
              <span>Filtrar por categoría</span>
              <span className="flex items-center gap-2 text-sky-700">
                {category}
                <Icon name="chevron" className="h-4 w-4" />
              </span>
            </button>

            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-sm font-bold text-sky-950">
                {productCountLabel}
              </p>
              {(search || category !== "Todos") && (
                <button
                  onClick={() => {
                    setSearch("")
                    setCategory("Todos")
                    setVisibleCount(PRODUCTS_PER_PAGE)
                  }}
                  className="text-xs font-bold text-sky-600 transition hover:text-sky-950"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
            {isProgressivePaginationSupported === false && (
              <p
                className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
                role="status"
              >
                La API todavía entrega el catálogo completo en una sola
                respuesta. Podés ver los productos, pero la carga progresiva
                estará activa cuando se actualice el servidor.
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
              {visibleProducts.map((product) => (
                <article key={product.id} className="group">
                  <div className="relative aspect-[4/4.3] overflow-hidden rounded-[1.5rem] bg-sky-50">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover sm:transition sm:duration-700 sm:group-hover:scale-105"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                    />
                    <Link
                      to={`/productos/${product.id}`}
                      className="absolute inset-0 z-10"
                      aria-label={`Ver ${product.name}`}
                    />
                    {product.tag && (
                      <span className="absolute top-4 left-4 z-20 rounded-full bg-white px-3 py-1.5 text-[10px] font-extrabold tracking-wide text-sky-950 uppercase shadow-sm">
                        {product.tag}
                      </span>
                    )}
                    {/* Botón flotante para computadora */}
                    <button
                      onClick={() => onAddToCart(product.id)}
                      disabled={product.stock <= 0}
                      className="absolute right-4 bottom-4 left-4 z-20 hidden h-12 translate-y-3 items-center justify-center gap-2 rounded-full bg-sky-950 text-sm font-bold text-white opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100 disabled:cursor-not-allowed disabled:opacity-50 sm:flex"
                    >
                      <Icon name="bag" className="h-4 w-4" />
                      {product.stock > 0 ? "Agregar a mi pedido" : "Sin stock"}
                    </button>
                  </div>
                  <div className="px-1 pt-4">
                    <p className="text-[10px] font-bold tracking-[0.15em] text-sky-500 uppercase">
                      {product.category}
                    </p>
                    <div className="mt-1">
                      <h3 className="font-semibold text-slate-800 transition hover:text-sky-600">
                        <Link to={`/productos/${product.id}`}>
                          {product.name}
                        </Link>
                      </h3>
                      <p className="mt-1 font-extrabold text-sky-950">
                        {formatPrice(product.price)}
                      </p>
                    </div>
                    {/* Botón simplificado para celular */}
                    <button
                      onClick={() => onAddToCart(product.id)}
                      disabled={product.stock <= 0}
                      className="mt-3 flex items-center gap-1.5 text-xs font-bold text-sky-600 disabled:cursor-not-allowed disabled:opacity-50 sm:hidden"
                    >
                      <Icon name="bag" className="h-4 w-4" />
                      {product.stock > 0 ? "Agregar a mi pedido" : "Sin stock"}
                    </button>
                    <button
                      onClick={() => onBuyNow(product.id)}
                      disabled={product.stock <= 0}
                      className="mt-3 flex h-10 w-full items-center justify-center rounded-full bg-sky-600 px-3 text-xs font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Comprar ahora
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {(canLoadMore ||
              isLoadingMoreProducts ||
              loadMoreError ||
              (isCatalogComplete &&
                filteredProducts.length > PRODUCTS_PER_PAGE)) && (
              <div
                className="mt-10 flex flex-col items-center gap-3"
                aria-live="polite"
              >
                <p className="text-sm font-medium text-slate-500">
                  Mostrando{" "}
                  <span className="font-extrabold text-sky-950">
                    {visibleProducts.length}
                  </span>{" "}
                  de{" "}
                  {isCatalogComplete || hasActiveFilters
                    ? filteredProducts.length
                    : totalProductCount}{" "}
                  productos
                </p>
                {isCompletingCatalog && hasActiveFilters && (
                  <p className="text-xs font-medium text-sky-700" role="status">
                    Cargando el catálogo completo para aplicar los filtros...
                  </p>
                )}
                {canLoadMore ? (
                  <button
                    type="button"
                    disabled={isLoadingMoreProducts}
                    onClick={async () => {
                      const nextVisibleCount = visibleCount + PRODUCTS_PER_PAGE
                      if (visibleProducts.length < filteredProducts.length) {
                        setVisibleCount(nextVisibleCount)
                        return
                      }

                      if (hasActiveFilters) {
                        await onLoadMoreProducts(null)
                        return
                      }

                      if (await onLoadMoreProducts(nextVisibleCount)) {
                        setVisibleCount(nextVisibleCount)
                      }
                    }}
                    className="rounded-full bg-sky-950 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-sky-950/15 transition hover:-translate-y-0.5 hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                  >
                    {isLoadingMoreProducts
                      ? "Cargando productos..."
                      : loadMoreError
                        ? "Reintentar carga"
                        : "Ver más productos"}
                  </button>
                ) : (
                  isCatalogComplete && (
                    <p className="text-xs font-bold tracking-wide text-sky-700">
                      Ya viste todos los productos
                    </p>
                  )
                )}
                {loadMoreError && (
                  <p
                    className="text-sm font-semibold text-rose-700"
                    role="alert"
                  >
                    No se pudieron cargar más productos: {loadMoreError}
                  </p>
                )}
              </div>
            )}

            {!isLoading &&
              !isCompletingCatalog &&
              !hasError &&
              filteredProducts.length === 0 && (
                <p className="py-20 text-center text-slate-500">
                  No encontramos productos con esa búsqueda.
                </p>
              )}
          </div>
        </div>
      </div>

      {mobileCategoriesOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            tabIndex={-1}
            className="absolute inset-0 bg-sky-950/50 backdrop-blur-sm"
            onClick={() => setMobileCategoriesOpen(false)}
            aria-label="Cerrar filtros de categoría"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-category-title"
            className="absolute inset-y-0 left-0 flex w-[88vw] max-w-sm flex-col bg-white shadow-2xl"
            onKeyDown={(event) => {
              if (event.key !== "Tab") return

              const focusable = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>(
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
          >
            <div className="flex items-center justify-between border-b border-sky-100 px-5 py-5">
              <div>
                <p className="section-kicker">Productos</p>
                <h2
                  id="mobile-category-title"
                  className="mt-1 text-xl font-extrabold text-sky-950"
                >
                  Filtrar por categoría
                </h2>
              </div>
              <button
                ref={mobileCategoriesCloseRef}
                type="button"
                onClick={() => setMobileCategoriesOpen(false)}
                className="grid h-10 w-10 place-items-center rounded-full bg-sky-50 text-sky-950"
                aria-label="Cerrar categorías"
              >
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="flex flex-col gap-1">
                {categories.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={category === item}
                    onClick={() => selectCategory(item)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                      category === item
                        ? "bg-sky-950 text-white"
                        : "text-slate-600 hover:bg-sky-50 hover:text-sky-950"
                    }`}
                  >
                    {item}
                    {category === item && (
                      <Icon name="check" className="h-4 w-4" />
                    )}
                  </button>
                ))}
              </div>
              {!isCatalogComplete && (
                <button
                  type="button"
                  onClick={onEnsureCatalog}
                  disabled={isLoadingMoreProducts}
                  className="mt-3 w-full rounded-xl border border-sky-100 px-4 py-3 text-left text-sm font-bold text-sky-700 transition hover:bg-sky-50 disabled:opacity-60"
                >
                  {isLoadingMoreProducts
                    ? "Cargando categorías..."
                    : loadMoreError
                      ? "Reintentar carga de categorías"
                      : "Cargar todas las categorías"}
                </button>
              )}
              {loadMoreError && (
                <p
                  className="mt-2 text-sm font-semibold text-rose-700"
                  role="alert"
                >
                  No se pudieron cargar las categorías: {loadMoreError}
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  )
}
