<!-- synced-with: DESIGN.md @ e5bd540d24abca44ab3e4b4d5fd3eae65ca06c02 -->

> [🇬🇧 English](./DESIGN.md) · 🇪🇸 **Español**

# Sistema de diseño

Un solo lenguaje visual para todas las pantallas de este template. Las
pantallas de referencia son `/admin/users`, `/admin/users/:id` y
`/admin/catalog`: una pantalla nueva debe verse como si fuera parte de ellas.
Cuando un patrón de abajo vive en un componente compartido, **usa el
componente en vez de reestilizar Ant Design localmente**; cuando una página
necesita algo que el componente no tiene, cambia el componente para que todas
las páginas lo reciban.

## Tokens

### Color

Los colores de la paleta viven en `src/src/shared/styles/variables.module.scss`
(`var(--color-<nombre>)`, y exports camelCase para TS). Los componentes no usan
un neutro de la paleta para una superficie, un texto o un borde: usan los
**tokens de rol** de `src/src/shared/styles/theme.scss` (`--color-bg`,
`--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`,
`--color-link`, `--color-danger`, ...), que el tema oscuro intercambia (ver _Tema
oscuro_). Los literales hexadecimales y `rgb()` solo se permiten en esos dos
archivos (stylelint).

| Rol                                                                | Token                    |
| ------------------------------------------------------------------ | ------------------------ |
| Marca, acciones principales, enlaces                               | `--color-primary`        |
| Texto principal, títulos                                           | `--color-arsenic`        |
| Texto secundario, descripciones, ayudas                            | `--color-dim-gray`       |
| Texto atenuado, placeholders                                       | `--color-spanish-gray`   |
| Bordes y separadores                                               | `--color-bright-gray`    |
| Fondo de página, cabecera de tabla, filas alternas, chips de clave | `--color-cultured`       |
| Superficies (cards, modales, drawers)                              | `--color-white`          |
| Errores, acciones destructivas                                     | `--color-lava`           |
| Separador del título de modal y drawer                             | `--color-blue-de-france` |

Los colores de estado solo se usan a través de `TagComponent` (ver abajo).

### Tipografía

Usa el mixin `global-typography($color, $weight, $size, $line-height)`
(`shared/styles/functions.scss`, Rubik). No pongas `font-family` a mano.

| Uso                         | Peso    | Tamaño / interlineado |
| --------------------------- | ------- | --------------------- |
| Título de página            | 700     | 18 / 22               |
| Título de sección           | 700     | 16 / 20               |
| Título de modal / drawer    | 500     | 20 / 24               |
| Cuerpo, etiqueta de campo   | 500     | 14 / 16–18            |
| Descripción                 | 400     | 14 / 20               |
| Ayuda, error, chip de clave | 400–500 | 12 / 16               |

### Espaciado y forma

- Escala de espaciado: 4, 6, 8, 12, 16, 20, 24 px. Prefiere `gap` en
  contenedores flex/grid antes que márgenes.
- Radios: 12 px la page card, 8 px tablas / cards / paneles internos, 6 px
  filas alternas, 4 px tags y chips de clave.
- Sombra: solo la page card (`0 0 16px 0 rgb(53 51 76 / 10%)`).

### Breakpoints

`media-query(mobile)` = 767 px, `media-query(desktop)` = 1024 px
(`shared/styles/functions.scss`). En TS, compara `useDimensions().widthSize`
con los mismos números (`COMPACT_MAX_WIDTH = 1024`). Cada pantalla se revisa
a **1440, 800 y 390 px** y nunca debe tener scroll horizontal.

## Layout

- **Contenedor de página**: ancho completo, fondo `--color-cultured`, padding
  20 px → 15 px (≤ 1024) → 10 px (≤ 767).
- **Page card** (`shared/ui/page-card`): superficie blanca que contiene la
  página; cabecera con título + descripción y luego el contenido.
- **Tabs** (`shared/ui/tabs`): subsecciones de una página. La pestaña activa
  vive en la URL (`?tab=`, navegando con `replace`), así que recargar o
  compartir el enlace la conserva.
- **Barra de acciones fija**: un editor cuyos cambios se guardan juntos (los
  permisos de un usuario o de un rol) termina en una barra fija abajo con
  _Volver_ (outlined) y _Guardar_ (primary); guardar pide confirmación.

## Datos

- **Escritorio (> 1024 px)**: `TableComponent` con el marco redondeado y la
  cabecera en negrita sobre `--color-cultured`. Las acciones de fila son
  botones pequeños de icono, alineados a la derecha, cada uno con
  `aria-label`.
- **Compacto (≤ 1024 px)**: los mismos datos como lista de cards con borde —
  título, filas clave/valor alternas y las acciones a la derecha. Nunca una
  tabla con scroll lateral en un teléfono.
- **Listas paginadas por el servidor**: una lista que puede crecer (la de
  usuarios) la pagina, busca y filtra la API, nunca el navegador. La página
  guarda un solo objeto de consulta (`page`, `limit`, filtros) y se lo pasa a
  su hook `use…Query`; la query key lo incluye y el hook usa
  `placeholderData: keepPreviousData`, así la página anterior sigue en
  pantalla mientras carga la siguiente, sin parpadeo del loader. El buscador
  pasa por `useDebouncedValue` (300 ms), de modo que escribir un nombre es una
  sola petición, y cualquier cambio de filtro o de búsqueda vuelve `page` a 1.
  El paginador muestra el `total` de la respuesta: el de la tabla en
  escritorio y `PaginationComponent` bajo las cards a ≤ 1024 px (tamaño de
  página 10). Los catálogos pequeños que la pantalla siempre necesita enteros
  (roles, acciones, módulos) no se paginan.
- **Todo paginador muestra su total**: siempre abajo a la izquierda, en la misma fila que los números de página (que
  quedan a la derecha), como `11-20 de 36 totales` (en inglés:
  `11-20 of 36 total`): el rango que se está viendo y cuántos existen.
  `TableComponent` y `PaginationComponent` ya lo pintan por defecto
  (`usePaginationTotal`, clave `common:pagination.total`), así que la página
  solo pasa `current`, `pageSize` y `total`. Nunca se redacta ni se formatea por
  pantalla, y nunca se arma un paginador con el `Pagination` o la paginación de
  `Table` de antd sin estos wrappers.
- **La consulta de una lista vive en la URL, no en `useState`**: `page`, el
  texto de búsqueda y los filtros van en el query string
  (`?page=3&q=ana&role=admin`) mediante `useListQueryParams`
  (`shared/lib/hooks`), escritos con `replace`. El estado del componente
  muere al abrir una fila, así que al volver (botón atrás del navegador, un
  enlace, una recarga) caería en la página 1. La fila que abre un detalle pasa
  `state: { from: pathname + search }`, y el botón Volver y el breadcrumb del
  detalle navegan a esa URL en lugar de a la ruta pelada de la lista. Toda
  lista paginada nueva sigue esto.
- **Celda de identidad**: la etiqueta legible arriba y la clave técnica
  debajo en un chip `<code>` (`--color-cultured`, 12 px).
- **Vacío, carga y error**: `SkeletonComponent` (`table`, o `cards` a
  ≤ 1024 px) mientras carga, `EmptyStateComponent` sin datos y cuando falla la
  carga (con botón _Reintentar_). Ver _Carga_ más abajo.

## Componentes

### Carga

Una pantalla que espera datos — una página, una pestaña, una lista, un
detalle, un formulario, un modal o un drawer — muestra `SkeletonComponent` con
la forma de lo que viene, nunca un spinner centrado. Variantes: `table` (lista
en escritorio), `cards` (la misma lista a ≤ 1024 px), `detail` (bloques con
título) y `form` (pares etiqueta e input, también el cuerpo de un modal o
drawer). En una lista paginada se pasa `rows={PAGE_SIZE}` para que la altura
coincida.

- **Mismo tamaño que el contenido**: un skeleton más alto o más bajo que el
  contenido real hace saltar la página. Se cambian los dos juntos.
- **Solo la primera carga**: una lista paginada conserva las filas anteriores
  mientras carga la siguiente página (`keepPreviousData`), no vuelve a un
  skeleton.
- **Retraso**: el componente no dibuja nada en los primeros 300 ms, así una
  petición rápida nunca muestra un parpadeo.
- **Nunca para siempre**: tras un fallo se muestra el estado de error con
  _Reintentar_, nunca un skeleton que parezca seguir trabajando.
- **Accesible por defecto**: `aria-busy` en el contenedor, las formas ocultas
  a la tecnología de asistencia y una línea de estado oculta; con
  `prefers-reduced-motion` el brillo se detiene.
- **Spinner**: `LoaderComponent` solo para el shell de la app y la resolución
  de rutas (`routes/`), donde no se conoce el layout. Un botón que ejecuta una
  acción usa su propia prop `loading`. Nunca se mezclan skeleton y spinner en
  la misma vista.

`src/test/loading-convention.test.ts` lo hace cumplir. La guía práctica es la
skill `create-skeleton`.

### Tags

`TagComponent` con un `variant` semántico: `default`, `primary`, `info`,
`success` (activo), `warning`, `danger` (inactivo, eliminado). La píldora de
un rol usa `getRoleTagVariant(role.key)`. No crees badges de colores a
medida.

### Breadcrumb

`BreadcrumbComponent` arriba de una página de detalle o de ajustes, con `>`
como separador. Su aspecto vive en el componente (`.breadcrumb`: enlaces y
separador en light-sky-blue, el último ítem en `--color-text` y sin clic), así
que una página nunca lo reestiliza. Si una página necesita un gancho de layout
(margen, área del grid), pasa su propio `className`; esa clase se **suma** a
`.breadcrumb`, no la reemplaza. Cada ítem anterior navega, el último es la
página actual.

### Botones

`ButtonComponent`: `type="primary"` para la acción principal (una por zona),
`color="primary" variant="outlined"` para la secundaria y `color="danger"`
outlined para desactivar/eliminar. Los iconos vienen de `react-icons/fi`. Un
botón de toolbar (p. ej. _Nuevo rol_) va a la derecha en escritorio y a ancho
completo a ≤ 1024 px.

### Modales y drawers: cuál usar

- **Crear o editar un registro** (un rol, un módulo, una acción, …) siempre
  abre un **modal de formulario**, centrado sobre la pantalla a la que
  pertenece.
- **Confirmar** algo destructivo o que cambia el acceso de alguien abre un
  **modal de confirmación**.
- Un **drawer** es solo para paneles laterales que apoyan la pantalla sin
  editar un registro: filtros y el menú de navegación en teléfonos.

Los dos componentes son dueños de todo su marco, así que las páginas nunca
estilizan clases `.ant-modal-*` ni `.ant-drawer-*`: solo maquetan sus campos.

### Modal de formulario

`ModalComponent` (`shared/ui/modal`) con `centered`, un `title` y las
acciones en `footer`:

- máscara con desenfoque; título en `--color-primary` 20/24 sobre un
  separador `--color-blue-de-france`, botón de cierre como una X sola (sin círculo);
- el cuerpo hace scroll cuando el formulario es más alto que la pantalla
  (`max-height: calc(100dvh - 240px)`), así el título y las acciones siguen
  visibles;
- **las acciones siempre van en la prop `footer`**: separadas por una línea
  `--color-bright-gray`, a la derecha (_Cancelar_ outlined primero, _Guardar_
  primary al final), a ancho completo en teléfonos.
- Ancho 420 px para formularios cortos, 520 px para los largos; en teléfonos
  ocupa el ancho de la pantalla menos los márgenes.

El `<form>` lleva un `id` y el botón de envío del pie usa
`htmlType="submit" form="<id>"`. Mientras se envía, el modal no se puede
cerrar (`mask={{ closable: !isSubmitting }}` y un `onCancel` que ignora el
clic). `destroyOnHidden` viene por defecto en el componente, así que cada
apertura empieza limpia.

### Modal de confirmación

`ModalComponent` centrado, 420 px, sin título, sin icono de cierre ni footer
propio: un mensaje en arsenic 15/22 y dos botones a la derecha, _Cancelar_
(outlined) y _Confirmar_ (primary, muestra `loading`). Mientras carga no se
puede cerrar (`mask={{ closable: !loading }}`). Úsalo para todo lo
destructivo o que cambie el acceso de alguien, y di qué va a pasar ("…se lo
quita a todos los roles y usuarios que lo tienen").

### Segundo factor: el paso de login y la configuración

- **Paso de login.** Cuando la contraseña es correcta y la cuenta tiene segundo factor, el login no navega: el formulario se
  cambia por `MfaChallengeComponent` (no es una ruta) con un campo, el código de la app (seis dígitos, se envía al sexto) o un
  código de recuperación (`XXXXX-XXXXX`, se envía con el botón), un interruptor entre ambos, el campo enfocado en cada cambio,
  los errores en un `role="alert"` y un enlace _Volver_. El token del reto vive en el estado de la página, nunca en storage, URL
  ni Redux.
- **Modal de configuración** (`two-step-verification`), un modal de formulario en cuatro pasos: primero la contraseña de la
  cuenta (no se envía nada a la API hasta que se confirma; el campo se vacía tras cada envío y la contraseña nunca se guarda), el
  QR con su clave de texto (siempre visible, para quien no tiene cámara), el código de confirmación y los códigos de
  recuperación.
- **Códigos de recuperación** se muestran una sola vez. Ofrecen copiar y descargar, y el modal no se puede cerrar hasta marcar
  _Los guardé_. Al cerrar desaparecen de la pantalla y de la memoria.
- **Login social** es solo un punto de extensión: `SocialLoginButtonsComponent` pinta un divisor y un botón por cada entrada de
  `SOCIAL_PROVIDERS` (vacía), y nada mientras esté vacía. Un proveedor debe terminar en el mismo manejo de `mfaRequired`.

### Drawers

`DrawerComponent` (`shared/ui/drawer`), solo para filtros y el menú en
teléfonos: máscara con desenfoque, sección blanca con 20 px de padding
lateral (16 px en teléfonos), el mismo título con separador y botón de cierre
con la X sola que los modales, cuerpo con scroll y las acciones en la prop `footer`
(fijo abajo, a ancho completo en teléfonos). Ancho:
`size={widthSize < 768 ? '100%' : 380}`.

### Formularios

- Etiqueta sobre el campo (500 14/16), un `*` rojo en los obligatorios, una
  ayuda debajo en dim gray y una línea de error en `--color-lava` que
  conserva su alto para que el formulario no salte.
- Inputs y selects de 40 px de alto y ancho completo.
- Validación con esquemas `yup` del `lib/` de la feature; los errores se
  muestran al tocar el campo o al enviar.
- Las notificaciones al guardar usan el alert provider de la app (éxito, o el
  mensaje del backend si falla).

## Textos

- Todo texto visible pasa por `i18next` (`es` y `en`), incluidos los
  `aria-label`; los plurales usan claves `_one` / `_other`.
- Mayúscula solo inicial en títulos y botones. Las claves técnicas
  (`USERS_ADMINISTRATION`) nunca se traducen.

## Qué ve el cliente

Las pantallas las usa un cliente, no un desarrollador. Muestra y deja editar
solo lo que entiende; todo lo que es cableado para el código se queda en la
base de datos y fuera de la interfaz.

- Los valores técnicos (keys, rutas, orden, relaciones padre-hijo) no se
  muestran ni se editan, salvo una key que el cliente tenga que escribir él
  mismo (un rol nuevo).
- Los registros que solo tienen sentido junto con código se crean en la base
  de datos, no desde una pantalla: módulos, acciones y permisos nunca se
  crean desde la interfaz y los permisos son una lista de solo lectura; de un
  módulo solo se edita su nombre, icono y grupo del menú, de una acción solo
  su nombre.
- Si algo no se puede hacer desde la pantalla, no muestres un botón
  deshabilitado: déjalo fuera.

## Estilos

- **Nunca uses estilos en línea**: nada de `style={{ … }}` en JSX, nunca.
  Todo estilo vive en el `.scss` propio del componente bajo una clase BEM.
  ESLint rechaza el atributo `style` (`no-restricted-syntax` en
  `eslint.config.js`), así que `bun run lint` y el hook de pre-commit fallan.
  Cuando el valor varía:
  - un conjunto fijo de valores (tamaños, variantes) → una clase modificadora
    por valor (`avatar--size-80`, generadas con `@each` en el scss);
  - un nivel o una cantidad (profundidad del árbol) → modificadores
    `--depth-<n>` generados con `@for`, con un máximo al que el código limita
    el valor (`indentDepth` en `pages/admin/catalog/catalog.hooks.ts`);
  - la altura de un input, select o botón compartido → su prop `height`
    (`"md"` = 40 px para formularios y filtros de administración, `"lg"` =
    45 px para las pantallas de autenticación), que añade una clase
    `control-height--<clave>` (`shared/ui/control-height`); no hay prop
    `width`: el ancho va en el scss de la pantalla, bajo el `className` que
    pasa;
  - un elemento dentro de un componente de terceros (un separador de antd, un
    ícono) → dale un `className` y estiliza esa clase.
- Sin excepciones, tests incluidos: un test comprueba clases, nunca un `style`.
- **Nunca uses `!important`**, en ninguna hoja de estilos. Stylelint lo
  rechaza (`declaration-no-important`), así que `bun run lint:styles` y el
  hook de pre-commit fallan. Cuando una regla no aplica:
  - gana un estilo por defecto de Ant Design → apúntale con la clase BEM del
    propio componente sobre el slot semántico (`classNames={{ body: 'x__body' }}`
    y `.x__body.ant-modal-body { … }`), que le gana a la clase única de antd
    sin `!important`;
  - el cambio lo necesitan todas las páginas → hazlo en el componente
    compartido (`shared/ui/*`), no en la página;
  - gana un `style` en línea → lleva ese valor a la hoja de estilos.
- Nada de hexadecimales fuera de la paleta, nada de `font-family` fuera del
  mixin tipográfico, nombres de clase BEM (stylelint también lo valida).

## Accesibilidad

- Todo `.tsx` se revisa con `jsx-a11y` (recommended). Un control tiene nombre
  accesible (un `label`, o `aria-label` si es un icono), lo clicable es un
  `button` o `a`, y un control interactivo nunca va dentro de otro.
- Cada página principal tiene una prueba con axe a su lado
  (`pages/**/*.page.test.tsx`, con `renderPage` y `accessibilityViolations` de
  `src/test/`). Una pantalla nueva lleva la suya. El contraste no se calcula en
  jsdom: `e2e/tests/accessibility.e2e.ts` ejecuta axe (`@axe-core/playwright`,
  `color-contrast` más las reglas de accesibilidad A/AA) en un navegador real sobre el login, la lista
  de usuarios y el perfil, en ambos temas. Una pantalla principal nueva se agrega
  a su lista `SCREENS`. El color del texto pasa por un token de rol
  (`--color-text`, `--color-text-muted`, `--color-link`), nunca por el
  `--color-primary` de marca (2,75:1 sobre blanco).
- Una infracción que aún no se puede corregir se lista en esa prueba con su
  razón (`accessibilityViolations` recibe una lista de aceptadas). Hoy no hay
  ninguna.
- Una cabecera de collapse con un control dentro (el checkbox del editor de
  permisos) usa `collapsible: 'icon'`: solo la flecha despliega el panel.

## Capacidades

### Analítica

`shared/lib/analytics/` es un puerto, no un proveedor. `track(event, props?)` y
`page(path)` no hacen nada hasta que se cumplan tres cosas: se registró un
adaptador con `setAnalyticsAdapter`, hay una cuenta con sesión
(`setAnalyticsUser`, se fija donde carga el perfil) y esa cuenta dio su
consentimiento (`setConsent(userId, true)`, guardado en `localStorage` como
`analytics-consent:<userId>`). El consentimiento es "no otorgado" por defecto,
así que sin proveedor la app no envía nada ni muestra banner. Las vistas de
página salen de `usePageTracking()` en el router a través de `sanitizePath`: los
segmentos numéricos y UUID pasan a `:id` y el query string y el hash nunca se
leen (`/admin/users/42?q=x#a` reporta `/admin/users/:id`).

Un proyecto que conecta un proveedor agrega su adaptador y su propio banner de
consentimiento:

```ts
setAnalyticsAdapter({
  track: (event, props) => provider.capture(event, props),
  page: (path) => provider.page(path),
});
// en los botones de aceptar / rechazar del banner:
setConsent(profile.id, true); // o false
```

### Tema oscuro

`theme.scss` define los tokens de rol dos veces: en `:root` (claro, armado con
la paleta) y en `:root[data-theme='dark']`. `ThemeProvider` / `useTheme()`
(`app/providers/theme/`) escribe `data-theme` en `<html>` antes del primer
render, y `AntdProvider` pasa antd a su algoritmo oscuro y toma como literales
los tokens de rol que necesita. El menú de perfil de la barra superior tiene el
interruptor. La elección se guarda por cuenta en `localStorage` bajo
`theme:<userId>` (`theme:anonymous` antes de iniciar sesión); sin valor
guardado decide el `prefers-color-scheme` del navegador. Para evitar un
parpadeo al recargar (el id de la cuenta solo se conoce cuando carga el perfil),
el último tema de una cuenta con sesión también se guarda en `theme-last`
(`light` o `dark`, sin identidad): antes de conocer el id el orden es
`theme-last`, `theme:anonymous`, sistema; con el id gana el `theme:<userId>` de
la cuenta, luego `theme-last` y luego el sistema. Se elimina al cerrar sesión y
cuando la sesión termina a la fuerza, así que la página de inicio de sesión
nunca lo hereda; el primer inicio de sesión tras cerrar sesión aún puede mostrar
un parpadeo. No se usa script en línea (la CSP lo prohíbe). Un cliente cambia la
marca de ambos temas reemplazando `theme.scss` (y la paleta de
`variables.module.scss`): todos los componentes leen tokens de rol, así que no
cambia nada más. Cada par texto/fondo debe mantener 4,5:1; el e2e de
accesibilidad lo verifica.

### PWA

Aplazada. La base no trae service worker, manifest ni aviso de instalación; se
diseñará en su propio cambio cuando un proyecto la necesite.

## Checklist para una pantalla nueva

1. Contenedor de página + page card, título y descripción.
2. Tabla en escritorio, cards a ≤ 1024 px; tags para el estado.
3. Formularios de crear/editar en un modal de formulario (`ModalComponent`)
   con las acciones en `footer`; drawers solo para filtros.
4. Acciones destructivas detrás del modal de confirmación.
5. Solo tokens de la paleta y el mixin tipográfico; nada de sobrescribir
   `.ant-*` en la hoja de estilos de la página, nada de `!important` y nada
   de `style` en línea.
6. Solo campos que el cliente entiende; los valores técnicos se quedan en la
   base de datos.
7. Revisada a 1440, 800 y 390 px sin scroll horizontal, en `es` y `en`.
8. Una prueba axe de la página y la navegación solo con teclado revisada.

## Pendientes conocidos

`FormField`, `ConfirmModal` y la lista de cards compacta viven en
`pages/admin/catalog/catalog.components.tsx`, y `/admin/users` tiene sus
propias copias de los mismos patrones. Son candidatos a moverse a
`shared/ui` la próxima vez que una tercera pantalla los necesite.
