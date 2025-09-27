# Innovación Alimentaria App

Sistema integral de gestión de calidad e inocuidad alimentaria para la industria de Costa Rica.

## Arquitectura

### Backend - Drupal Headless
- **Framework**: Drupal 11.x
- **Herramientas**: DDEV para desarrollo local
- **APIs**: JSON:API, REST API, MCP (Model Context Protocol)
- **Base de datos**: MariaDB 10.11
- **URL de desarrollo**: https://innovacion-alimentaria.ddev.site

### Frontend - React + Tailwind 4
- **Framework**: React 18 con TypeScript
- **Estilos**: Tailwind CSS 4.0 (Beta)
- **Build Tool**: Vite
- **Estado**: React Query + Context API
- **Routing**: React Router 6

## Jerarquía de Usuarios

1. **Administrador del Sistema** - Gestión técnica de la plataforma
2. **Gestor/Administrador Medio** - Administración general del negocio
3. **Regente (Ingeniero de Alimentos)** - Autoridad técnica y legal
4. **Supervisor** - Jefe de equipo/turno
5. **Operario** - Usuario de primera línea

## Instalación y Configuración

### Backend (Drupal)

```bash
cd backend
ddev start
ddev composer install
ddev drush site:install standard --db-url="mysql://db:db@db:3306/db" --site-name="Innovación Alimentaria" --account-name=admin --account-pass=admin123 --account-mail=admin@example.com -y
ddev drush en jsonapi jsonapi_extras restui rest mcp_support -y
```

### Frontend (React)

```bash
cd frontend
npm install
# Copiar archivo de variables de entorno
cp .env.example .env
# Iniciar servidor de desarrollo (NO ejecutar aún según instrucciones)
# npm run dev
```

## Funcionalidades Principales

### Por Tipo de Usuario

#### Gestor/Administrador Medio
- Dashboard global con métricas de alto nivel
- Gestión de usuarios Regentes
- Administración de categorías (Sedes, Departamentos)
- Reportes consolidados y exportación (CSV/PDF)

#### Regente (Ingeniero de Alimentos)
- Dashboard de cumplimiento con alertas
- Gestión de documentación y versionado
- Diseño de registros y formularios digitales
- Gestión de Supervisores
- Análisis y exportación de datos del equipo

#### Supervisor
- Dashboard centrado en el equipo
- Gestión de Operarios
- Revisión y aprobación de registros
- Exportación para gestión de equipo

#### Operario
- Dashboard "Mis Tareas"
- Llenado de registros via dispositivos móviles
- Consulta de procedimientos
- Descarga individual de registros

## APIs Disponibles

### MCP (Model Context Protocol)
- `GET /api/mcp/status` - Estado del sistema
- `GET /api/mcp/schema` - Esquema de la aplicación
- `GET /api/mcp/entities/{type}` - Entidades por tipo

### JSON:API (Drupal)
- `GET /jsonapi/user/user` - Usuarios
- `GET /jsonapi/node/{type}` - Contenido por tipo
- Endpoints CRUD completos para todas las entidades

## Desarrollo

### Tecnologías Clave

#### Tailwind CSS 4.0
- Nuevo engine Oxide (10x más rápido)
- Configuración CSS-first
- Detección automática de contenido
- Container queries integradas
- Soporte para transforms 3D
- Colores wide gamut

#### Drupal 11 Headless
- JSON:API habilitado por defecto
- Módulos personalizados para MCP
- Sistema de roles jerárquico
- CORS configurado para React

### Estructura del Proyecto

```
inal_app/
├── backend/           # Drupal headless con DDEV
│   ├── web/          # Docroot de Drupal
│   ├── .ddev/        # Configuración DDEV
│   └── composer.json # Dependencias PHP
├── frontend/         # React + Tailwind 4
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   └── package.json
├── descripcion.md    # Requisitos completos
└── README.md
```

## URLs de Desarrollo

- **Backend**: https://innovacion-alimentaria.ddev.site
- **Frontend**: http://localhost:3000 (cuando se inicie)
- **API MCP**: https://innovacion-alimentaria.ddev.site/api/mcp/status
- **JSON:API**: https://innovacion-alimentaria.ddev.site/jsonapi

## Próximos Pasos

1. ✅ Configurar backend Drupal con DDEV
2. ✅ Instalar y configurar módulos JSON:API
3. ✅ Crear sistema de roles jerárquico
4. ✅ Implementar MCP para Claude
5. ✅ Preparar estructura React con Tailwind 4
6. 🔄 Desarrollar componentes basados en diseños
7. 🔄 Implementar autenticación
8. 🔄 Crear tipos de contenido para compliance
9. 🔄 Integrar frontend con backend APIs

## Credenciales de Desarrollo

- **Drupal Admin**: admin / admin123
- **Frontend Demo**: cualquier usuario/contraseña (mock auth)

El sistema está listo para desarrollo. El backend está completamente configurado y funcionando, y el frontend tiene toda la estructura preparada con Tailwind 4.