import { createBrowserRouter } from "react-router"
import Site from "../App"
import IniciarSesion from "../seccions/IniciarSesion"
import Registro from "../seccions/Registro"
import Perfil from "../seccions/Perfil"
import RecuperarContrasena from "../seccions/RecuperarContrasena"

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Site,
  },
  {
    path: "/productos",
    Component: Site,
  },
  {
    path: "/productos/:productId",
    Component: Site,
  },
  {
    path: "/checkout",
    Component: Site,
  },
  {
    path: "/servicios",
    Component: Site,
  },
  {
    path: "/dejar-resena",
    Component: Site,
  },
  {
    path: "/iniciar-sesion",
    Component: IniciarSesion,
  },
  {
    path: "/registro",
    Component: Registro,
  },
  {
    path: "/perfil",
    Component: Perfil,
  },
  {
    path: "/recuperar-contrasena",
    Component: RecuperarContrasena,
  },
  {
    path: "*",
    Component: Site,
  },
])
