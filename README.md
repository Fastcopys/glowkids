# GlowKids

Sitio público y panel administrativo de GlowKids construido con Next.js, Prisma y PostgreSQL.

## Instalación local

1. Instala dependencias:

```bash
npm install
```

2. Para usar una base PostgreSQL existente, copia `.env.example` como `.env.local` y configura:

```env
DATABASE_URL="postgresql://usuario:password@localhost:5432/glowkids?schema=public"
ADMIN_EMAIL="admin@glowkids.ec"
ADMIN_PASSWORD="una-clave-temporal-unica"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASSWORD=""
SMTP_FROM=""
MFA_ENCRYPTION_KEY="genera-un-secreto-aleatorio-de-al-menos-32-caracteres"
```

3. Para usar PostgreSQL local embebido, inicia el servidor:

```bash
npm run db:start
```

En otra terminal, crea la base, aplica las migraciones y genera el usuario inicial:

```bash
npm run db:setup
```

El setup crea `.env`, genera una contraseña temporal de un solo uso y la muestra en consola. La contraseña no se conserva en el archivo de entorno.

Si utilizas PostgreSQL externo, aplica las migraciones con:

```bash
npx prisma migrate deploy
```

4. Crea el usuario administrativo inicial en una base externa:

```bash
npm run db:seed
```

El seed crea roles y permisos mínimos. No sobrescribe usuarios existentes ni contiene una contraseña fija.

5. Inicia la aplicación:

```bash
npm run dev
```

6. Abre `http://localhost:3000/admin/login`.

## Primer acceso

- Ingresa con `ADMIN_EMAIL` y `ADMIN_PASSWORD`.
- El sistema solicitará cambiar la contraseña temporal.
- Después de cambiarla, inicia sesión nuevamente.
- La sesión dura ocho horas y se guarda como cookie HTTP-only.

## Producción

```bash
npm run build
npm start
```

Antes del despliegue:

- Usa una `DATABASE_URL` administrada y secretos distintos por entorno.
- Ejecuta `prisma migrate deploy`.
- Ejecuta el seed solo cuando debas crear el usuario inicial.
- Configura HTTPS y `NEXT_PUBLIC_SITE_URL` con el dominio definitivo.
- No publiques `ADMIN_PASSWORD` ni archivos `.env`.
- Los informes originales y sus imágenes se guardan en almacenamiento privado local. Configura `PRIVATE_REPORT_STORAGE_DIR` en un volumen persistente, restringe su acceso al proceso de la aplicación e inclúyelo en copias de seguridad protegidas. No coloques esta ruta dentro de `public`.

## Panel disponible

- `/admin`: resumen operativo.
- `/admin/citas`: consulta y actualización de estados.
- `/admin/horarios`: configuración de disponibilidad.
- `/admin/pagos`: registro interno de pagos.
- `/admin/recursos`: gestión de contenido educativo.
- `/admin/eventos`: gestión de talleres y eventos.
- `/admin/solicitudes`: seguimiento de contactos.
- `/admin/auditoria`: registro de acciones administrativas.
- `/admin/usuarios`: gestión de cuentas y estados.
- `/admin/seguridad`: configuración MFA TOTP.

Los cambios de citas y solicitudes requieren permisos validados en servidor y quedan registrados en auditoría.

## Portales privados

- `/portal-familias`: citas, objetivos y documentos autorizados.
- `/portal-terapeutas`: agenda, pacientes asignados y registro de sesiones.

Los portales requieren cuentas con rol y perfil vinculados. Las consultas filtran por representante autorizado o profesional asignado.

## Funciones operativas

- Disponibilidad por profesional, sede y horario.
- Prevención de reservas duplicadas con transacciones serializables.
- Reprogramación y auditoría de cambios.
- Registro de pagos sin datos bancarios.
- Recursos educativos publicados desde el panel.
- Talleres con capacidad e inscripciones.
- Registro clínico básico con trazabilidad.
- Recuperación de contraseña por SMTP.
- Bloqueo temporal por intentos fallidos.
- MFA TOTP opcional.
- Exportación CSV autorizada.
- Health check de base de datos en `/api/health`.

## Integraciones pendientes

Los proveedores externos deben configurarse antes de producción:

- Correo/SMS/WhatsApp para confirmaciones y recordatorios.
- Almacenamiento privado S3 para documentos reales.
- Facturación electrónica compatible con el SRI.
- Integración de almacenamiento privado S3 para documentos reales.
- Integración de pagos electrónicos.
- Integración de facturación electrónica SRI.
