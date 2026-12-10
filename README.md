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
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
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

## Publicación
En Vercel, indicar **Root Directory: `frontend`** y la variable `VITE_API_URL` con la URL pública del backend.
El backend se publica aparte, en un servicio compatible con Python (ver `backend/README.md`).
