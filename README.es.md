<!-- synced-with: README.md @ 8c0b5ae501da5458caf3f4e4a27d7c76b43dc52d -->

> [🇬🇧 English](./README.md) · 🇪🇸 **Español**

# base-react-ts-vite

Template base para proyectos front-end de React +
TypeScript + Vite. Provee infraestructura reutilizable (cliente HTTP,
scaffolding de autenticación, i18n, alertas, store) para que un proyecto
nuevo no tenga que reconstruir lo básico desde cero.

**Esto no es una app de negocio.** Los servicios de autenticación
(`getPermissionsAuthenticationService`, `getUserRolesAuthenticationService`)
devuelven datos simulados a propósito — son placeholders que deben
reemplazarse por el backend real que integre el proyecto consumidor, no un
bug.

## Por qué esta estructura

- **`pages → features → shared`, no una división en capas clásica.** Un
  layout `controllers/services/models` agrupa el código por _rol
  técnico_; este template lo agrupa por _dominio de negocio_
  (`features/<name>/`), de forma que todo lo que una feature necesita —
  sus llamadas a la API, su slice de store, tipos, mensajes de
  validación — vive junto y puede entenderse (o eliminarse) como una
  unidad. `shared/` solo contiene código sin significado de negocio
  (wrappers de UI genéricos, el cliente HTTP, hooks), y `pages/` solo
  conecta rutas con features. La regla se impone mecánicamente con los
  bloques `no-restricted-imports` de `eslint.config.js`, no solo por
  convención.
- **El anidamiento doble `src/src/` es intencional**, un requisito de
  infraestructura organizacional externo a este template — no lo
  colapses.
- **Bun, no npm/pnpm/yarn.** Instalaciones más rápidas, un único lockfile
  (`bun.lock`) y una herramienta menos a la que fijarle versión. El campo
  `engines` de `src/package.json` activamente orienta a no usar las
  otras.
- **Redux Toolkit para estado global/entre features, `use-immer` para
  estado local de componentes.** Dos problemas distintos (estado de app
  compartido que sobrevive a la navegación vs. el borrador de trabajo de
  un formulario) resueltos con la herramienta que encaja en cada uno, en
  vez de forzar a un solo sistema de estado a hacer ambas cosas.
- **Una división `*.service.ts` / `*.queries.ts` por feature**, en vez de
  llamar a TanStack Query directamente desde los componentes: el servicio
  es un fetcher `async` plano (fácil de testear unitariamente, sin
  dependencia de React), y el archivo `*.queries.ts` lo envuelve en
  `useQuery`/`useMutation` con una factory de query-keys e invalidación de
  caché. Ver `features/authentication/api/authentication.queries.ts` como
  ejemplo de referencia, o la skill `integrate-api-endpoint` para el
  patrón completo.

## Primeros pasos

```bash
git clone https://github.com/MrSmurf09/aca-ingenieria-web-frontend.git
cd aca-ingenieria-web-frontend
mise trust && mise run setup   # instala las herramientas fijadas + registra los git hooks + hace `bun install` en src/
cd src
bun run dev                    # http://localhost:5173
```

Por dónde empezar:

1. **Una feature existente como implementación de referencia** —
   `src/src/features/authentication/` muestra el patrón completo:
   end-points, tipos, servicio, queries, slice de store y su propio
   `README.md`.
2. **Antes de hacer push**, ejecuta `bun run check` (lint + tipos + pruebas + cspell + formato).

## Scripts disponibles

Ejecutalos desde `src/`.

### `bun run dev`

Levanta el servidor de desarrollo.
Abrí

```bash
http://localhost:5173/
```

en tu navegador.

### `bun run dev:docker`

El mismo servidor de desarrollo, pero enlazado a `0.0.0.0:8080` para usar
dentro de un contenedor (ver `Dockerfile.dev` / `compose.yaml` /
`make dev`). Cada target de `make`, salvo `down-all` (borra volúmenes e
imágenes), también existe como `mise run <nombre>`.

### `bun run build`

Compila la aplicación para producción.
El resultado se guarda en la carpeta `dist` con bundles optimizados.

### `bun run preview`

Sirve localmente el build de producción.

### `bun run lint`

Corre ESLint sobre todo el proyecto.

### `bun run typecheck`

Corre el compilador de TypeScript en modo no-emit (`tsc -b`).

### `bun run test`

Corre la suite de Vitest.

### `bun run cspell`

Escanea el repo buscando palabras fuera de su diccionario en inglés (más
la pequeña lista de excepciones del proyecto), haciendo cumplir la regla
de código-solo-en-inglés de `AGENTS.md`. También corre automáticamente
como hook de `pre-commit`, pero ejecutalo vos mismo después de cualquier
cambio no trivial — archivos/carpetas nuevos, renombres, ediciones
grandes — en vez de esperar a que lo detecte el commit. Al agregar texto
en español orientado al producto, solo tiene lugar en los dos canales que
documenta `AGENTS.md` (locales JSON de `i18next`, `*.messages.const.ts`);
una palabra literal en español en cualquier otro lugar — incluyendo
nombres de archivos/carpetas — hace fallar este check.

### `bun run check`

Corre `lint` + `typecheck` + `test` + `cspell` + `format:check` en
secuencia — el único comando a correr antes de considerar terminado
cualquier cambio.

### `bun run optimize:svg`

Optimiza recursivamente todos los SVG dentro de `src/assets` usando SVGO.

### `bun run format`

Formatea todo el repositorio con Prettier (no solo `src/`), usando el
`.prettierrc` de la raíz y respetando lo que listan `.gitignore` y
`.prettierignore`. `bun run format:check` lo verifica sin escribir. El
hook de pre-commit ya formatea los archivos en stage, así que esto es
sobre todo para limpiezas puntuales.

## Variables de entorno

Para configurar las variables de entorno del proyecto, creá un archivo
nuevo llamado `.env` dentro de la carpeta `src` (`src/.env`). Este archivo
contendrá todas las variables de entorno usadas en el proyecto.

Por ejemplo, agregá la siguiente línea al archivo `src/.env` para
configurar la URL de la API:

```bash
VITE_API_URL = http://localhost:3001
VITE_API=/api/v1
```

Nota: `authentication.end-points.ts` tiene valores de conexión por
defecto — cambialos según el proyecto de backend con el que integres.

## Estructura de carpetas

```
src/src/
├── app/                   # Cableado global: providers, routes, store (no pertenece a ninguna feature)
│   ├── layout/            # Componentes del app-shell con lógica de negocio (navbar, side nav)
│   ├── providers/         # Alert, Ant Design, TanStack Query
│   ├── routes/            # Wrapper de elemento de ruta
│   └── store/             # configureStore + root reducer + reducer global `ui`
├── assets/                # Imágenes, iconos, export central (@assets)
├── features/               # Dominios de negocio — pages → features → shared
│   ├── authentication/
│   └── settings-profile/
├── pages/                  # Una carpeta por página, agrupadas por módulo
│   ├── app/
│   ├── authentication/     # login, recovery-password, validate-code, new-password, denied, not-found
│   ├── home/                # página de showcase, sin lógica de negocio — queda fuera de features/
│   └── settings/
│       └── profile/
├── routes/                  # Árboles de rutas app/public/protected/dashboard
└── shared/
    ├── lib/                 # Infra HTTP, config/constantes, modelos de error, hooks genéricos, observability (@shared/lib)
    ├── styles/               # SCSS global (variables, funciones, fuentes)
    ├── translations/         # i18n (locales en/es)
    └── ui/                   # Componentes genéricos: button, inputs, modal, table, etc. (@shared/ui)
```

Cada una de `app/`, `features/`, `shared/lib/`, `shared/ui/`, y la mayoría
de las features/pages individuales tiene su propio `README.md` con el
detalle un nivel más abajo que este.

## Metodología BEM con SCSS

En este proyecto seguimos la metodología **Block-Element-Modifier (BEM)** combinada con **SCSS** para mantener una estructura de CSS modular, escalable y mantenible.

### Estructura BEM

- **Block (`.button`)**: representa un componente independiente y reutilizable.
- **Element (`.button__icon`)**: un elemento hijo que depende del block y no puede existir por sí solo.
- **Modifier (`.button--primary`)**: una variación del block que altera su apariencia o comportamiento.

### Ejemplo en SCSS

```scss
.button {
  border: none;
  color: white;
  cursor: pointer;
  padding: 10px 20px;
  border-radius: 5px;
  background-color: #007bff;

  &__icon {
    margin-right: 8px;
  }

  &--primary {
    background-color: #0056b3;
  }

  &--secondary {
    background-color: #6c757d;
  }
}
```
