# 🎾 Frontend — Catamarca Pádel

Frontend de Trabajo Práctico Final — Interfaz web de la plataforma para el ecosistema del pádel en Catamarca.

Aplicación web Single Page Application (SPA) desarrollada con **React**, **Vite** y **Tailwind CSS** para explorar complejos de pádel por departamento en Catamarca, consultar torneos con pronóstico meteorológico en tiempo real, contactar profesores certificados y gestionar sedes y competencias según el rol del usuario.

**🌐 Demo en vivo:** https://catamarcapadel.netlify.app/

---

## 🚀 Tecnologías Utilizadas

- **React & Vite:** Biblioteca de interfaz de usuario y entorno de compilación ultrarrápido.
- **React Router:** Enrutamiento dinámico de vistas públicas, fichas de detalle, rutas protegidas y navegación fluida.
- **Tailwind CSS:** Estilizado responsivo con paleta personalizada (`primary`, `secondary`, `surface`) y soporte para modo claro/oscuro.
- **React Hook Form:** Gestión y validación de formularios (registro, login, alta/edición de clubes, torneos y perfiles de profesores).
- **Axios:** Cliente HTTP con interceptores automáticos para inyección de Token JWT en cada petición al Backend.
- **APIs Externas Integradas:**
  - **Open-Meteo API:** Pronóstico meteorológico extendido (hasta 16 días) integrado en la ficha de cada torneo según la ubicación de su sede.
  - **ArgentinaDatos API:** Consulta de feriados nacionales cercanos a la fecha del torneo.
  - **Google Maps:** Mapas embebidos interactivos y enlaces directos de geolocalización en cada club.

---

## 📁 Estructura del Proyecto

```text
padel-catamarca-frontend/
├── public/
│   └── _redirects       # Regla SPA para recarga en Netlify
├── src/
│   ├── assets/          # Imágenes y recursos estáticos
│   ├── components/      # Componentes reutilizables (ClubCard, Layout, ProtectedRoute...)
│   ├── constants/       # Departamentos de Catamarca, categorías, etc.
│   ├── context/         # AuthContext, ThemeContext
│   ├── hooks/           # useFetch y hooks personalizados
│   ├── pages/           # Vistas principales y formularios
│   ├── services/        # Instancia de Axios y servicios externos
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── package.json
└── README.md



🛠️ Cómo correr el proyecto localmente
Requisitos previos
Node.js >= 18

pnpm (npm i -g pnpm o corepack enable)

El Backend corriendo en http://localhost:3000/api (ver README del backend)

Pasos
Clonar el repositorio:

Bash
git clone [https://github.com/licsel75/padel-catamarca-frontend-git.git](https://github.com/licsel75/padel-catamarca-frontend-git.git)
cd padel-catamarca-frontend-git
Instalar las dependencias:

Bash
pnpm install
Crear el archivo .env a partir del ejemplo:

Bash
cp .env.example .env
Completar la variable apuntando al Backend:

Fragmento de código
VITE_API_URL=http://localhost:3000/api
Correr la aplicación en modo desarrollo:

Bash
pnpm run dev
La aplicación quedará disponible en http://localhost:5173.


🔐 Variables de EntornoVariableDescripciónEjemploVITE_API_URLURL base de la API del Backendhttp://localhost:3000/api⚠️ Nota: Nunca subas el archivo .env al repositorio. Solo debe versionarse .env.example.

🗺️ Vistas y Funcionalidades Principales
🌍 Vistas Públicas
Inicio / Guía de Clubes (/):

Hero principal con acceso directo al calendario de torneos.

Buscador en tiempo real por nombre o dirección y filtro por los 16 departamentos de Catamarca.

Píldoras de acceso rápido dinámicas según los departamentos con clubes activos y contador dinámico de resultados.

Priorización de Clubes Sponsors: los complejos auspiciantes (esSponsor: true) se muestran primeros con borde dorado e insignia oficial.

Detalle de Club (/clubes/:id):

Información completa del complejo (dirección, departamento, servicios, teléfono con contacto directo por WhatsApp).

Mapa interactivo embebido de Google Maps y enlaces a redes sociales.

Listado de torneos programados en esa sede y navegación rápida hacia el club anterior/siguiente.

Calendario de Torneos (/torneos y /torneos/:id):

Clasificación temporal en pestañas (Próximos, En Curso y Finalizados) con agrupación automática por mes.

Filtros combinados por categoría, departamento y club.

Ficha de detalle con sedes vinculadas, premios, botón para guardar en Mis Favoritos, feriados cercanos y pronóstico del clima día por día (Open-Meteo).

Directorio de Profesores (/profesores):

Listado de entrenadores certificados (APA / AJPP) con categoría y botón de contacto directo por WhatsApp.

Historia del Pádel en Catamarca:

Línea de tiempo de los clubes pioneros, el fenómeno Tapia, federalización y Salón de la Fama.

🔒 Vistas Autenticadas y Panel de Gestión
Registro e Inicio de Sesión (/registro, /login): Flujo completo con selección de rol (jugador, organizador, dueño_club, profesor).

Agenda de Favoritos (/admin?tab=favoritos): Torneos guardados por el usuario en MongoDB para seguimiento rápido.

Panel de Administración / Gestión (/admin):

Gestión CRUD de Clubes (/admin/clubes/crear, /admin/clubes/editar/:id), incluyendo el interruptor exclusivo para administradores (⭐ Club Sponsor).

Gestión CRUD de Torneos (/admin/crear, /admin/editar/:id) con soporte para eventos individuales o multisede.

Aprobación de cuentas pendientes y administración de roles (solo admin).


🏗️ Arquitectura y Decisiones Técnicas
Estructura Modular: Organización clara en components/, pages/, hooks/, services/, context/ y constants/.

Custom Hook useFetch: Centraliza el manejo de estados de carga (loading), errores (error) y datos (data) en las consultas públicas.

Sincronización con Backend: El estado de sesión y los permisos de visualización en UI se sincronizan mediante JWT y validación de roles, delegando la seguridad crítica al servidor.

Modo Claro/Oscuro: Implementado mediante ThemeContext con persistencia en localStorage y toggle accesible desde el navbar.



🚧 Limitaciones del MVP y Mejoras Futuras
Gestión de Imágenes de Clubes (Cloud Storage): Migrar las imágenes estáticas de src/assets hacia subida mediante FormData y almacenamiento en Cloudinary o AWS S3.

Pasarela de Pagos para Inscripciones: Integrar Mercado Pago (Checkout Pro) para el pago de inscripciones con generación de ticket automático.

Validaciones Compartidas con Zod: Tipar esquemas de validación compartidos entre Frontend y Backend.

Notificaciones Automáticas: Envío de alertas por correo (Nodemailer/Resend) o WhatsApp Cloud API ante cambios de fecha o confirmación de inscripción.

Reserva de Turnos: Gestión de disponibilidad horaria de canchas en tiempo real.



🚀 Deploy en Producción
Frontend (Netlify): https://catamarcapadel.netlify.app/

Backend API (Render): https://padel-catamarca-api.onrender.com

ℹ️ El Backend en Render puede tardar ~50 segundos en despertar si estuvo inactivo (plan gratuito).

🔐 Credenciales de Prueba
Usuario Demo (Rol Jugador): demo.jugador@padel.com / Demo1234

Administrador: (Credenciales enviadas por privado al equipo docente por seguridad en producción).

👤 Autoría
Autor: Selemin Salim Héctor

Materia: Trabajo Práctico Final — Diseño Web Full Stack

Institución: Nodo Tecnológico

Año: 2026

📄 Licencia
Este proyecto se distribuye con fines académicos. Consultá con el autor antes de reutilizarlo con fines comerciales.