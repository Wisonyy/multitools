# MultiTools Online

Plataforma de herramientas gratuitas en línea (PDF, calculadoras y productividad).

```
multi tools online/
├── frontend/   Web en React + Vite + Tailwind (se publica en Vercel)
└── backend/    API en Python + FastAPI para las herramientas PDF
```

## Ejecutar el frontend
```bash
cd frontend
npm install      # solo la primera vez
npm run dev      # http://localhost:5173
```

Otros comandos (dentro de `frontend/`):
```bash
npm test         # pruebas automáticas
npm run build    # versión de producción en frontend/dist
npm run preview  # revisar la versión de producción
```

## Ejecutar el backend (Comprimir, Proteger, Desbloquear y Office a PDF)
Ver `backend/README.md`. Resumen (PowerShell, en otra terminal):
```powershell
cd backend
py -m venv .venv                                                  # solo la primera vez
.venv\Scripts\python -m pip install -r requirements-dev.txt       # solo la primera vez
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000 --env-file .env
```
Las demás herramientas funcionan sin backend.

## Estructura del frontend
```
frontend/src/
  components/   Piezas reutilizables (Header, Footer, SearchBar, ToolCard, AdSlot, Seo…)
  pages/        Páginas completas (Home, CategoryPage, ToolPage, LegalPage, NotFound)
  data/         categories.js y tools.js: el catálogo de herramientas
  tools/        Código de cada herramienta, por categoría
  hooks/        Lógica reutilizable (useToolFilters)
  utils/        Funciones puras (búsqueda) + sus pruebas
  services/     Llamadas al backend (PDF)
```

## Cómo añadir una herramienta
1. Crea el componente, por ejemplo `frontend/src/tools/calculators/AgeCalculator.jsx`.
2. En `frontend/src/data/tools.js`, cambia en su entrada
   `component: null` por `component: () => import('../tools/calculators/AgeCalculator.jsx')`.
3. Listo: la tarjeta pierde "Próximamente" y `/calculadora-de-edad` muestra la herramienta.

## Publicidad
Ver `frontend/.env.example`. Mientras `VITE_ADSENSE_CLIENT` esté vacío no se muestra ningún anuncio en producción.

## SEO: cada herramienta con su propia URL en Google
`npm run build` hace dos cosas: compila la web con Vite y luego ejecuta `scripts/prerender.mjs`, que crea:
- un HTML por página (`dist/unir-pdf/index.html`, `dist/categoria/pdf/index.html`…) con su título, descripción,
  URL canónica, datos estructurados (schema.org) y contenido legible sin JavaScript;
- `dist/sitemap.xml` con todas las URL y `dist/robots.txt` que lo enlaza;
- `dist/404.html` para las URL que no existen.

Antes de compilar para producción, define la URL pública en `frontend/.env.production`:
```
VITE_SITE_URL=https://tudominio.com
```
Los títulos y descripciones salen de `src/data/tools.js` y `src/data/seo.js` (lo mismo para la web y para Google).
Tras publicar, da de alta el dominio en **Google Search Console** y envía `https://tudominio.com/sitemap.xml`.

## Publicación en el VPS (nginx)
**Guía paso a paso y scripts automáticos: [`deploy/README.md`](deploy/README.md).** Lo de abajo es la referencia.

Web y API en el mismo dominio (necesario también para la cookie de las cuentas). Ejemplo de `server`:
```nginx
server {
    server_name tudominio.com;
    root /var/www/multitools/frontend/dist;

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        client_max_body_size 110m;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Cada URL sirve su propio HTML generado (/unir-pdf → /unir-pdf/index.html);
    # las que no existen devuelven un 404 de verdad (importante para Google).
    location / {
        try_files $uri $uri/index.html =404;
    }
    error_page 404 /404.html;

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```
Con `VITE_API_URL` vacío. El backend se configura según `backend/README.md`.

**Dominio del proyecto: `https://multitoools.com`** (ya está en `frontend/.env.production`). Usa siempre esa forma,
sin `www`, y redirige la variante con `www` para que Google no vea dos copias de cada página:
```nginx
server {
    server_name www.multitoools.com;
    return 301 https://multitoools.com$request_uri;
}
```
En el `.env` del backend del VPS: `ALLOWED_ORIGINS=https://multitoools.com`. En Google Cloud Console añade
`https://multitoools.com` en «Orígenes de JavaScript autorizados».
Nota: `npm run preview` no sigue esta regla (sirve el inicio para todas las URL); para ver el HTML de una página
en local, abre `http://localhost:4173/unir-pdf/` con la barra final.
