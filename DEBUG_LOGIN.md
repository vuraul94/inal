# 🐛 Debug Login Issues

## He implementado las siguientes mejoras para debugear el problema:

### 1. ✅ CORS Headers Added
- Agregado headers CORS al backend
- Soporte para OPTIONS requests
- Headers específicos para localhost:3000

### 2. ✅ Proxy Debug Logging
- Agregado logging detallado en Vite proxy
- Verás logs de requests en la consola del servidor

### 3. ✅ Frontend Debug Logging
- Agregado console.logs detallados en useAuth
- Mostrará cada paso del proceso de login

### 4. ✅ Backend Verified
- El backend funciona correctamente
- Login test exitoso: `gestor` / `123456`

## 🔍 Cómo debugear:

### 1. Reinicia el frontend:
```bash
cd frontend
npm run dev
```

### 2. Abre las Developer Tools en el navegador:
- F12 → Console tab
- F12 → Network tab

### 3. Intenta login con:
- Usuario: `gestor`
- Password: `123456`

### 4. Revisa los logs:

**En la consola del terminal (donde está npm run dev):**
- Verás logs del proxy: "Sending Request to the Target"
- Verás respuestas: "Received Response from the Target"

**En la consola del navegador (F12):**
- Verás: 🔐 Attempting login with: gestor
- Verás: 📩 Login response: {...}
- O verás: ❌ Login error: {...}

**En la Network tab:**
- Busca request a `/api/auth/login`
- Revisa status code y response

## 🚨 Posibles problemas y soluciones:

### Problema 1: Error de CORS
**Síntomas:** Error en Network tab con "CORS policy"
**Solución:** Verificar que el backend tenga los headers CORS

### Problema 2: 404 Not Found
**Síntomas:** Request a /api/auth/login retorna 404
**Solución:** Verificar que DDEV esté corriendo
```bash
cd backend
ddev describe
```

### Problema 3: 500 Internal Server Error
**Síntomas:** Error 500 en Network tab
**Solución:** Verificar logs de Drupal
```bash
ddev logs
```

### Problema 4: Proxy no funciona
**Síntomas:** Request va a localhost:3000/api en lugar del backend
**Solución:** Reiniciar el servidor dev
```bash
# Ctrl+C para parar
npm run dev
```

## 📋 Checklist de verificación:

- [ ] DDEV está corriendo: `ddev describe`
- [ ] Frontend está en puerto 3000: `http://localhost:3000`
- [ ] Browser dev tools están abiertos
- [ ] Consola del terminal muestra logs del proxy
- [ ] Consola del navegador muestra logs de autenticación

## 🆘 Si sigue fallando:

### Compárteme:
1. **Logs de la consola del navegador** (lo que aparece después de 🔐)
2. **Logs de la Network tab** (status code del request)
3. **Logs del terminal** (proxy requests)

### Test manual del backend:
```bash
ddev exec "curl -X POST 'https://innovacion-alimentaria.ddev.site/api/auth/login' -H 'Content-Type: application/json' -d '{\"username\": \"gestor\", \"password\": \"123456\"}'"
```

Esto debería retornar un JSON con success: true.

¡Con estos logs podré identificar exactamente dónde está el problema! 🕵️