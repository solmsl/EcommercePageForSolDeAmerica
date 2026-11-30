import { API_BASE_URL } from "./api"

export interface CustomerUser {
  id: number

  name: string

  email: string

  rol: string

  telefono?: string | null
}

interface CustomerSession {
  user: CustomerUser

  token: string
}

const SESSION_KEY = "sol-de-america.customer-session"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isCustomerSession(value: unknown): value is CustomerSession {
  if (!isRecord(value) || !isRecord(value.user)) return false

  return (
    typeof value.token === "string" &&
    value.token.length > 0 &&
    Number.isInteger(value.user.id) &&
    typeof value.user.name === "string" &&
    typeof value.user.email === "string" &&
    typeof value.user.rol === "string"
  )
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

function readCustomerSession(): CustomerSession | null {
  const storedSession = sessionStorage.getItem(SESSION_KEY)

  if (!storedSession) return null

  try {
    const parsed: unknown = JSON.parse(storedSession)

    if (
      isCustomerSession(parsed) &&
      parsed.user.rol.toLowerCase() === "cliente"
    ) {
      return parsed
    }
  } catch {
    sessionStorage.removeItem(SESSION_KEY)

    return null
  }

  sessionStorage.removeItem(SESSION_KEY)

  return null
}

async function authenticate(
  endpoint: "login" | "register",

  fields: Record<string, string>,

  persistSession = true,
): Promise<CustomerUser> {
  const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
    method: "POST",

    headers: {
      Accept: "application/json",

      "Content-Type": "application/json",
    },

    body: JSON.stringify(fields),
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error("El servidor devolvió una respuesta que no se pudo leer.")
  }

  if (!response.ok) {
    throw new Error(
      getApiMessage(payload) ??
        `No se pudo completar la solicitud (HTTP ${response.status}).`,
    )
  }

  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new Error(
      "La respuesta de autenticación no tiene el formato esperado.",
    )
  }

  if (!isCustomerSession(payload.data)) {
    throw new Error("La API no devolvió una sesión válida.")
  }

  const { user, token } = payload.data

  if (user.rol.toLowerCase() !== "cliente") {
    throw new Error(
      "Este acceso es solo para clientes. Los administradores deben ingresar desde el panel.",
    )
  }

  const customerUser: CustomerUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    rol: user.rol,
  }

  if (persistSession) {
    const session: CustomerSession = {
      user: customerUser,
      token,
    }

    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } catch {
      throw new Error("No se pudo guardar la sesión en este navegador.")
    }
  }

  return customerUser
}

export function loginCustomer(
  email: string,

  password: string,
): Promise<CustomerUser> {
  return authenticate("login", { email, password })
}

export function registerCustomer(
  name: string,

  email: string,

  password: string,
): Promise<CustomerUser> {
  return authenticate("register", { name, email, password }, false).then(
    (user) => {
      logoutCustomer()
      return user
    },
  )
}

export function getCustomerSessionUser(): CustomerUser | null {
  return readCustomerSession()?.user ?? null
}

export function getCustomerAccessToken(): string | null {
  return readCustomerSession()?.token ?? null
}

function isCurrentCustomerSession(token: string): boolean {
  return readCustomerSession()?.token === token
}

export function logoutCustomer() {
  sessionStorage.removeItem(SESSION_KEY)
}

export async function refreshCustomerSession(): Promise<CustomerUser | null> {
  const session = readCustomerSession()

  if (!session) return null

  const response = await fetch(`${API_BASE_URL}/user`, {
    headers: {
      Accept: "application/json",

      Authorization: `Bearer ${session.token}`,
    },
  })

  if (!isCurrentCustomerSession(session.token)) return null

  if (response.status === 401 || response.status === 403) {
    logoutCustomer()

    return null
  }

  if (!response.ok) {
    throw new Error("No se pudo actualizar la sesión del usuario.")
  }

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error("La sesión devolvió una respuesta que no se pudo leer.")
  }

  const user =
    isRecord(payload) && isRecord(payload.data) ? payload.data : payload

  if (!isCurrentCustomerSession(session.token)) return null

  if (
    !isRecord(user) ||
    !Number.isInteger(user.id) ||
    typeof user.name !== "string" ||
    typeof user.email !== "string"
  ) {
    throw new Error("La API no devolvió un usuario válido.")
  }

  const rol = typeof user.rol === "string" ? user.rol : session.user.rol

  if (rol.toLowerCase() !== "cliente") {
    logoutCustomer()

    return null
  }

  const updatedUser: CustomerUser = {
    id: Number(user.id),

    name: user.name,

    email: user.email,

    rol,

    telefono:
      typeof user.telefono === "string" || user.telefono === null
        ? user.telefono
        : session.user.telefono,
  }

  if (!isCurrentCustomerSession(session.token)) return null

  sessionStorage.setItem(
    SESSION_KEY,

    JSON.stringify({ user: updatedUser, token: session.token }),
  )

  return updatedUser
}

export async function getCustomerProfile(): Promise<CustomerUser> {
  const session = readCustomerSession()

  if (!session) throw new Error("Iniciá sesión para ver tu perfil.")

  const response = await fetch(`${API_BASE_URL}/perfil`, {
    headers: {
      Accept: "application/json",

      Authorization: `Bearer ${session.token}`,
    },
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error("La API no devolvió una respuesta válida.")
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      logoutCustomer()

      throw new Error(
        "Tu sesión no está autenticada. Iniciá sesión nuevamente para ver tu perfil.",
      )
    }

    throw new Error(getApiMessage(payload) ?? "No se pudo cargar el perfil.")
  }

  const data =
    isRecord(payload) && isRecord(payload.data) ? payload.data : payload

  if (
    !isRecord(data) ||
    !Number.isInteger(data.id) ||
    typeof data.name !== "string" ||
    typeof data.email !== "string"
  ) {
    throw new Error("La respuesta del perfil no tiene el formato esperado.")
  }

  const profile: CustomerUser = {
    id: Number(data.id),

    name: data.name,

    email: data.email,

    rol: typeof data.rol === "string" ? data.rol : session.user.rol,

    telefono:
      typeof data.telefono === "string" || data.telefono === null
        ? data.telefono
        : session.user.telefono,
  }

  sessionStorage.setItem(
    SESSION_KEY,

    JSON.stringify({ user: profile, token: session.token }),
  )

  return profile
}

export async function updateCustomerProfile(fields: {
  name: string

  email: string

  telefono?: string
}): Promise<CustomerUser> {
  const session = readCustomerSession()

  if (!session) throw new Error("Iniciá sesión para editar tu perfil.")

  const response = await fetch(`${API_BASE_URL}/perfil`, {
    method: "PATCH",

    headers: {
      Accept: "application/json",

      "Content-Type": "application/json",

      Authorization: `Bearer ${session.token}`,
    },

    body: JSON.stringify(fields),
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error("La API no devolvió una respuesta válida.")
  }

  if (!response.ok) {
    throw new Error(
      getApiMessage(payload) ?? "No se pudo actualizar el perfil.",
    )
  }

  const data =
    isRecord(payload) && isRecord(payload.data) ? payload.data : payload

  const profile: CustomerUser = {
    id:
      isRecord(data) && typeof data.id === "number" ? data.id : session.user.id,

    name:
      isRecord(data) && typeof data.name === "string" ? data.name : fields.name,

    email:
      isRecord(data) && typeof data.email === "string"
        ? data.email
        : fields.email,

    rol:
      isRecord(data) && typeof data.rol === "string"
        ? data.rol
        : session.user.rol,

    telefono:
      isRecord(data) && typeof data.telefono === "string"
        ? data.telefono
        : (fields.telefono ?? session.user.telefono),
  }

  sessionStorage.setItem(
    SESSION_KEY,

    JSON.stringify({ user: profile, token: session.token }),
  )

  return profile
}

export async function requestPasswordReset(email: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/forgot-password`, {
    method: "POST",

    headers: {
      Accept: "application/json",

      "Content-Type": "application/json",
    },

    body: JSON.stringify({ email }),
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error("La API no devolvió una respuesta válida.")
  }

  if (!response.ok) {
    throw new Error(
      getApiMessage(payload) ?? "No se pudo solicitar la recuperación.",
    )
  }

  return isRecord(payload) && typeof payload.message === "string"
    ? payload.message
    : "Revisá tu correo para continuar."
}

export async function resetCustomerPassword(fields: {
  email: string

  token: string

  password: string

  password_confirmation: string
}): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/reset-password`, {
    method: "POST",

    headers: {
      Accept: "application/json",

      "Content-Type": "application/json",
    },

    body: JSON.stringify(fields),
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error("La API no devolvió una respuesta válida.")
  }

  if (!response.ok) {
    throw new Error(
      getApiMessage(payload) ?? "No se pudo restablecer la contraseña.",
    )
  }

  return isRecord(payload) && typeof payload.message === "string"
    ? payload.message
    : "Contraseña restablecida correctamente."
}
