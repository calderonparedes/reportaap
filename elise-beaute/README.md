# ◈ Élise Beauté — Sistema de Reservas Online

Aplicación web completa para gestión de citas de un centro de estética.  
Frontend React + Vite · Backend Serverless (Vercel) · Correos con Resend

---

## Estructura del proyecto

```
elise-beaute/
├── api/
│   └── send-email.js        ← Serverless function (correos con Resend)
├── public/
│   └── favicon.svg
├── src/
│   ├── App.jsx              ← Toda la aplicación React
│   └── main.jsx             ← Punto de entrada
├── .env.example             ← Plantilla de variables de entorno
├── .gitignore
├── index.html
├── package.json
├── vercel.json              ← Configuración de Vercel
└── vite.config.js
```

---

## Requisitos previos

- **Node.js** versión 18 o superior → https://nodejs.org
- **Git** → https://git-scm.com
- Cuenta en **GitHub** → https://github.com
- Cuenta en **Vercel** (gratis) → https://vercel.com
- Cuenta en **Resend** (gratis) → https://resend.com *(para correos)*

---

## Correr en local (desarrollo)

```bash
# 1. Entra a la carpeta del proyecto
cd elise-beaute

# 2. Instala dependencias
npm install

# 3. Crea tu archivo de variables de entorno
cp .env.example .env.local
# Edita .env.local y agrega tu RESEND_API_KEY

# 4. Inicia el servidor de desarrollo
npm run dev
# → Abre http://localhost:3000
```

> **Nota sobre el API en local:** el endpoint `/api/send-email` solo
> funciona desplegado en Vercel. En local puedes usar `vercel dev`
> si tienes la Vercel CLI instalada (`npm i -g vercel`).

---

## Publicar en Vercel (producción)

### Opción A — Desde GitHub (recomendado, deploys automáticos)

```bash
# 1. Crea un repositorio en GitHub y sube el proyecto
git init
git add .
git commit -m "🚀 Initial commit"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/elise-beaute.git
git push -u origin main

# 2. Ve a https://vercel.com → "Add New Project"
# 3. Importa tu repositorio de GitHub
# 4. Vercel detecta Vite automáticamente → haz clic en "Deploy"
# 5. Agrega las variables de entorno (ver sección de abajo)
# 6. ¡Listo! Cada git push desplegará automáticamente
```

### Opción B — Desde la terminal (Vercel CLI)

```bash
# Instala Vercel CLI
npm install -g vercel

# Dentro de la carpeta del proyecto
vercel login
vercel --prod
# Sigue las instrucciones en pantalla
```

---

## Variables de entorno en Vercel

Una vez desplegado, ve a tu proyecto en Vercel:
**Settings → Environment Variables** y agrega:

| Nombre | Valor | Entornos |
|--------|-------|----------|
| `RESEND_API_KEY` | `re_xxxxxxxxxxxx` | Production, Preview, Development |

> ⚠️ **Nunca** pongas la API key directamente en el código.

---

## Activar correos con Resend

1. Crea cuenta en [resend.com](https://resend.com)
2. Ve a **Domains → Add Domain** y verifica tu dominio (`elisebeaute.cl`)
   - Agrega los registros DNS que Resend te indica
   - Espera verificación (minutos a horas)
3. Ve a **API Keys → Create API Key**
4. Copia la clave (`re_xxxxxxxxxxxx`)
5. Agrégala en Vercel como `RESEND_API_KEY`
6. En `api/send-email.js` actualiza el remitente:
   ```js
   const FROM_ADDRESS = "Élise Beauté <reservas@TU-DOMINIO.cl>";
   ```
7. En la sección Configuración del panel admin, pon el email del negocio

### ¿Cuándo se envían correos?

| Acción admin | Correo al cliente | Correo al negocio |
|---|---|---|
| Confirmar reserva | ✅ Detalles de cita confirmada | ✅ Notificación interna |
| Cancelar reserva | ✅ Notificación de cancelación | ✅ Notificación interna |

---

## Credenciales de prueba

| Acceso | Credencial |
|--------|-----------|
| Email admin | `admin@elise.cl` |
| Contraseña | `admin123` |

> Cambia estas credenciales antes de ir a producción real.

---

## Funcionalidades incluidas

**Página pública:**
- Landing con hero, servicios y sección de por qué elegirnos
- Flujo de reserva en 3 pasos (fecha/hora → datos → confirmación)
- Calendario con horarios disponibles (respeta pausas y duración de servicios)
- No muestra horas pasadas al reservar para el día de hoy
- Botón flotante de WhatsApp con mensaje predefinido

**Panel de administración:**
- Dashboard con KPIs y gráficos
- Gestión de reservas con vista calendario (diaria / semanal / mensual)
- Indicadores visuales de reservas nuevas (verde) y pendientes (ámbar)
- Registro manual de reservas (para reservas por teléfono o WhatsApp)
- Gestión de servicios con subida de imágenes desde PC
- Gestión de horarios: horario base + override por día específico
- Control de meses habilitados para reservas
- Apariencia: 5 paletas de colores, logo, nombre y tagline
- Configuración de WhatsApp y correo del negocio
- Analítica de rendimiento por servicio

---

## Próximos pasos (pendiente)

### Sistema de abono (pagos)

La app ya está preparada arquitectónicamente. Para activar:

**Opción A — Mercado Pago** (más fácil para Chile)
```
npm install mercadopago
```
Agrega en `.env.local`:
```
MP_ACCESS_TOKEN=APP_USR-xxxxxxxxxxxx
MP_PUBLIC_KEY=APP_USR-xxxxxxxxxxxx
```
Crea `api/create-payment.js` que genere la preferencia de pago.

**Opción B — Transbank Webpay**
```
npm install transbank-sdk
```
Requiere afiliación comercial con Transbank.

### Base de datos (persistencia)

Actualmente los datos viven en memoria React (se pierden al recargar).
Para persistencia real, integra **Supabase** (gratis):
```
npm install @supabase/supabase-js
```
Tablas necesarias: `bookings`, `services`, `schedule`, `date_overrides`, `settings`.

### Autenticación real

Reemplaza el login hardcodeado con **Supabase Auth** o **NextAuth**.

---

## Tecnologías

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite |
| Estilos | CSS-in-JS (inline styles + CSS variables) |
| Fuentes | Cormorant Garamond + Jost + Inter (Google Fonts) |
| Backend | Vercel Serverless Functions (Node.js 20) |
| Correos | Resend API |
| Deploy | Vercel |

---

## Soporte

Para dudas sobre la integración de pagos, base de datos o cualquier
personalización adicional, contacta al equipo de desarrollo.
