# Frontend del Helpdesk ERP

Aplicación web del sistema de soporte para el ERP/POS de "Sistemas Integrados S.A.", hecha en React 19 (JavaScript) con Vite 8 y Material UI 9. Proyecto de aula de Bases de Datos No Relacionales, UFPS Ocaña.

Necesita los otros dos repositorios de la organización funcionando: la base de datos cargada con [base-de-datos](https://github.com/Helpdesk-erp/base-de-datos) y la API corriendo con [backend](https://github.com/Helpdesk-erp/backend).

## Requisitos

- Node.js 22 o superior.
- pnpm 10 o superior. El proyecto usa pnpm, no npm. Si no lo tiene instalado:

```bash
npm install -g pnpm
```

## Ejecutar

```bash
pnpm install
```

```bash
pnpm run dev
```

Con el backend corriendo en el puerto 8080, la aplicación queda en `http://localhost:5173`. Vite pasa las llamadas a `/api` al backend (ver `vite.config.js`). Para servir el build desde otro lugar, defina `VITE_API_URL` con la dirección completa de la API.

Los usuarios de prueba y su contraseña están en el [README de base-de-datos](https://github.com/Helpdesk-erp/base-de-datos#usuarios-de-prueba). En modo desarrollo, la pantalla de login los muestra para llenarlos con un clic.

## Despliegue en Vercel

En Vercel no corre el proxy de Vite, así que `vercel.json` hace ese trabajo en producción. Pasa las llamadas a `/api/...` al backend desplegado en Railway (`backend-production-ee8b2537.up.railway.app`) y responde `index.html` en cualquier otra ruta, para que `/login` o `/tickets` carguen aunque se recargue la página. El navegador solo habla con el dominio de Vercel, por eso no hace falta configurar CORS en el backend. Si el backend cambia de dirección, hay que actualizarla en `vercel.json`.

## Dependencias y seguridad

`pnpm-workspace.yaml` tiene `minimumReleaseAge: 1440`: pnpm solo instala versiones publicadas hace más de un día. La mayoría de los paquetes maliciosos que llegan al registro se detectan y se retiran en pocas horas, así que esa espera los deja por fuera. Por eso, si una librería sacó versión hoy, `pnpm add` instala la anterior. Es lo esperado.

pnpm tampoco ejecuta los scripts de instalación de las dependencias a menos que se autoricen. Por ese tipo de scripts se propagaron los ataques recientes al registro de npm.

No suba un `package-lock.json`. Si alguien corre `npm install` por error, el `.gitignore` lo deja por fuera.

## Carpetas de `src`

| Carpeta | Contenido |
|---|---|
| `api/` | `cliente.js`: hace las peticiones, agrega el token y convierte los errores del backend en `ErrorApi` |
| `auth/` | Sesión del usuario (contexto de React) y las rutas protegidas por rol o permiso |
| `componentes/` | Piezas que comparten las pantallas: marco con el menú, tablas de tickets, gráfico de barras, buscador de la base de conocimiento, diálogos de confirmación, de pago, de contraseña temporal y de cambio de contraseña |
| `paginas/` | Login, registro, recuperación de contraseña, el asistente y un dashboard por rol en `dashboards/`. Cada módulo en su carpeta: `tickets/`, `clientes/`, `empleados/`, `usuarios/`, `pagos/`, `capacitaciones/`, `conocimiento/` |
| `utilidades/` | Formato de fechas y pesos en español, etiquetas de los estados, reglas de los formularios y avisos |

## Pantallas por rol

El menú lateral solo muestra lo que el rol puede usar, según los permisos de la colección `roles`. El menú de la cuenta (las iniciales arriba a la derecha) tiene **Cambiar contraseña** para todos los roles; sirve para dejar la contraseña temporal que llega por correo.

| Ruta | Rol | Qué se hace |
|---|---|---|
| `/recuperar` | Sin sesión | Pedir el enlace para crear una contraseña nueva. Se llega desde «¿Olvidó su contraseña?» del login |
| `/restablecer#token` | Sin sesión | La página del enlace del correo. Revisa que el enlace siga vigente, quita el token de la barra de direcciones y pide la contraseña nueva |
| `/asistente` | Todos | Chat con el asistente con IA. Responde con la base de conocimiento, muestra los artículos que usó y, si es un cliente y no hay solución, ofrece abrir un ticket |
| `/tickets` | Todos | Cliente: todos sus tickets. Agente: los asignados. Administrador y auditor: todos, con filtros |
| `/tickets/nuevo` | Cliente | Formulario dinámico: los datos técnicos salen de `campos_ticket` del paquete |
| `/tickets/:id` | Todos | Detalle e historial. Cliente: editar, eliminar, confirmar y cerrar. Administrador: asignar. Agente: atender, escribir la solución y resolver |
| `/conocimiento/nuevo/:ticketId` | Agente | Artículo a partir de un ticket resuelto |
| `/clientes`, `/clientes/nuevo`, `/clientes/:id` | Administrador (auditor en solo lectura) | Registrar, editar contacto, contratar paquetes, registrar pagos, inactivar |
| `/empleados`, `/empleados/nuevo`, `/empleados/:id` | Administrador | Registrar, editar contrato y retirar |
| `/usuarios` | Administrador | Cuentas de empleados, cambiar correo, rol y estado, marcar credenciales enviadas |
| `/pagos` | Administrador (auditor en solo lectura) | Historial y registro de pagos aprobados o rechazados |
| `/mis-pagos` | Cliente | Historial completo de sus pagos con el total pagado (RF-36) |
| `/capacitaciones` | Administrador, agente y cliente | Programar y cancelar; registrar asistencia; inscribirse |

## Librerías

| Librería | Para qué |
|---|---|
| React Router 7 | Rutas: `/login`, `/registro`, `/recuperar`, `/restablecer`, un dashboard por rol y las pantallas de la tabla anterior |
| TanStack Query | Peticiones con caché. Los dashboards se actualizan solos cada 30 segundos |
| React Hook Form | Formularios con validación por campo. Los errores del backend llegan al campo con `setError` |
| Material UI y MUI X Charts | Componentes adaptables a celular y gráficos de barras |

El tema arranca en el modo claro u oscuro del sistema operativo. El botón de sol y luna de la barra superior (y del login y el registro) lo cambia, y el navegador recuerda la elección.
