# Testing Guide - Rol Gestor

## Cómo Probar las Funcionalidades del Gestor

### 🔐 Iniciar Sesión como Gestor

1. **Inicia el frontend:**
   ```bash
   cd frontend
   npm install  # si no lo has hecho
   npm run dev
   ```

2. **Accede a:** `http://localhost:3000`

3. **Credenciales para probar el rol Gestor:**
   - **Usuario**: `gestor` (o `admin`)
   - **Contraseña**: `123` (cualquier contraseña funciona)

### ✅ Funcionalidades Implementadas

#### 1. **Dashboard Global del Gestor**
- **Ruta**: `/` o `/dashboard`
- **Características**:
  - ✅ Métricas globales (Sedes, Usuarios, Regentes Activos, Cumplimiento)
  - ✅ Lista de sedes con indicadores de cumplimiento
  - ✅ Alertas recientes del sistema
  - ✅ Estadísticas de actividad diaria
  - ✅ Acciones rápidas para gestión

#### 2. **Gestión de Regentes**
- **Ruta**: `/regentes`
- **Características**:
  - ✅ Lista completa de regentes con información detallada
  - ✅ Estadísticas: Total, Activos, Inactivos, Sedes cubiertas
  - ✅ Filtros por nombre/email y sede
  - ✅ Cambio de estado (Activo/Inactivo)
  - ✅ Acciones: Editar, Eliminar
  - ✅ Vista responsive y moderna

#### 3. **Navegación Jerárquica**
- ✅ Menú específico para rol Gestor
- ✅ Navegación activa (highlight del elemento actual)
- ✅ Acceso restringido por roles
- ✅ Links funcionando con React Router

#### 4. **Sistema de Autenticación por Roles**
- ✅ Login diferenciado por usuario
- ✅ Asignación automática de roles
- ✅ Protección de rutas por rol
- ✅ Dashboard específico según rol

### 🧪 Casos de Prueba

#### Prueba 1: Dashboard Global
1. Inicia sesión con `gestor`/`123`
2. Verifica que aparezcan las métricas globales
3. Revisa las sedes listadas con sus indicadores
4. Comprueba las alertas recientes

#### Prueba 2: Gestión de Regentes
1. Ve a "Gestión Regentes" en el menú lateral
2. Usa los filtros de búsqueda
3. Cambia el estado de un regente (Activo/Inactivo)
4. Verifica que las estadísticas se actualicen

#### Prueba 3: Navegación y Permisos
1. Verifica que solo el rol "gestor" vea las opciones específicas
2. Prueba con otros roles (`regente`, `supervisor`, `operario`)
3. Confirma que cada rol tiene su vista apropiada

### 📋 Usuarios de Prueba

| Usuario | Contraseña | Rol | Dashboard |
|---------|------------|-----|-----------|
| `gestor` | `123` | gestor | Dashboard Global + Gestión completa |
| `admin` | `123` | gestor | Same as gestor |
| `regente` | `123` | regente | Dashboard estándar |
| `supervisor` | `123` | supervisor | Dashboard estándar |
| `operario` | `123` | operario | Dashboard estándar |

### 🔄 Próximas Funcionalidades

#### Pendientes para el Rol Gestor:
- [ ] Administración de Sedes (`/sedes`)
- [ ] Reportes Globales con exportación (`/reportes`)
- [ ] Gestión de categorías (Departamentos)
- [ ] Sistema de permisos granular
- [ ] Modal para crear/editar regentes
- [ ] Integración con backend Drupal
- [ ] Exportación CSV/PDF

### 🐛 Notas de Desarrollo

- Los datos son **mock/demo** por ahora
- La autenticación es simulada (cualquier contraseña funciona)
- Las acciones (editar, eliminar) muestran confirmaciones pero no persisten
- El backend Drupal está configurado pero no integrado aún

### 🎯 Estado Actual

**Dashboard del Gestor**: ✅ **COMPLETADO**
- Vista global de métricas organizacionales
- Gestión de regentes con funcionalidades CRUD
- Navegación jerárquica basada en roles
- Sistema de autenticación por roles
- UI moderna con Tailwind 4

El sistema está listo para continuar con las siguientes funcionalidades: gestión de sedes y reportes globales.