# Mis Compras

Aplicación web progresiva (PWA) para gestionar tu lista de deseos, planificar tus ahorros y hacer seguimiento histórico de precios.

## Estructura de carpetas

```text
mis-compras/
├── index.html                  # Estructura HTML principal y modales
├── manifest.json               # Configuración PWA para instalar en móvil
├── sw.js                       # Service Worker para soporte offline
├── README.md                   # Documentación del proyecto
├── assets/
│   └── icons/                  # Iconos vectoriales PWA
├── css/
│   ├── variables.css           # Paleta esmeralda luminoso (Versión Clara y Oscura)
│   ├── base.css                # Reset, tipografía y controles base
│   ├── layout.css              # Barra superior, KPIs, filtros desplegables y grid móvil
│   ├── components.css          # Tarjetas, stickers en línea y modales
│   └── charts.css              # Gráfico SVG de seguimiento de precios
└── js/
    ├── config.js               # Categorías, monedas y plantillas de Instagram
    ├── icons.js                # Biblioteca centralizada de iconos SVG
    ├── storage.js              # Persistencia en localStorage y respaldo JSON
    ├── scraper.js              # Extracción de metadatos desde enlaces
    ├── ui.js                   # Renderizado de interfaz y gráficos
    └── app.js                  # Controlador principal y eventos
```

## Cómo subir a GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio en GitHub.
2. Ve a **Settings → Pages**.
3. En **Source**, selecciona la rama `main` y la carpeta `/ (root)` y guarda.
4. En segundos tendrás tu enlace web listo para abrir desde el computador o instalar en tu teléfono.
