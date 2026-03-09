# 🏨 Hotel Backend — NestJS + PostgreSQL + TypeORM

Sistema de gestión de habitaciones para hotel pequeño.

---

## Stack

| Capa       | Tecnología                         |
|------------|-------------------------------------|
| Framework  | NestJS 10                           |
| Base datos | PostgreSQL                          |
| ORM        | TypeORM (sync automático en dev)    |
| Auth       | JWT + Passport                      |
| Tiempo real| Socket.IO (WebSockets)              |
| Validación | class-validator + class-transformer |

---

## Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno
cp .env.example .env
# → Editar .env con tus credenciales de PostgreSQL

# 3. Crear la base de datos en PostgreSQL
createdb hotel_db

# 4. Iniciar en modo desarrollo
npm run start:dev
```

Al arrancar, NestJS:
1. Conecta a PostgreSQL
2. Crea todas las tablas automáticamente (synchronize: true en dev)
3. Hace seed de las 21 habitaciones (101-107, 201-207, 301-307)

---

## Estructura de carpetas

```
src/
├── auth/
│   ├── auth.controller.ts     ← POST /auth/login, /register, GET /auth/me
│   ├── auth.service.ts
│   ├── auth.dto.ts
│   ├── auth.module.ts
│   └── jwt.strategy.ts
│
├── rooms/
│   ├── room.entity.ts         ← Tabla: rooms
│   ├── rooms.controller.ts    ← GET/POST/PATCH /rooms
│   ├── rooms.service.ts       ← Lógica de estados + seed
│   ├── rooms.dto.ts
│   └── rooms.module.ts
│
├── guests/
│   ├── guest.entity.ts        ← Tabla: guests
│   ├── guests.controller.ts
│   ├── guests.service.ts
│   ├── guests.dto.ts
│   └── guests.module.ts
│
├── stays/
│   ├── stay.entity.ts         ← Tabla: stays
│   ├── stays.controller.ts    ← POST /stays/check-in, /check-out
│   ├── stays.service.ts       ← Lógica principal de check-in/out
│   ├── stays.dto.ts
│   └── stays.module.ts
│
├── payments/
│   └── payment.entity.ts      ← Tabla: payments
│
├── gateway/
│   ├── hotel.gateway.ts       ← WebSocket /hotel namespace
│   └── gateway.module.ts
│
├── common/
│   ├── guards/
│   │   └── jwt-auth.guard.ts  ← Protege todas las rutas
│   └── decorators/
│       ├── public.decorator.ts     ← @Public() para rutas abiertas
│       └── current-user.decorator.ts ← @CurrentUser()
│
├── database/
│   └── database.config.ts     ← Configuración TypeORM
│
├── app.module.ts
└── main.ts
```

---

## Base de datos (tablas generadas por TypeORM)

### `users`
| Columna    | Tipo      | Descripción              |
|------------|-----------|--------------------------|
| id         | uuid (PK) |                          |
| email      | varchar   | único                    |
| name       | varchar   |                          |
| password   | varchar   | bcrypt hash              |
| isActive   | boolean   |                          |
| createdAt  | timestamp |                          |

### `rooms`
| Columna      | Tipo      | Descripción                        |
|--------------|-----------|------------------------------------|
| id           | uuid (PK) |                                    |
| number       | varchar   | "101", "202", etc. (único)         |
| floor        | int       |                                    |
| type         | enum      | single / double / suite            |
| status       | enum      | available / occupied / cleaning    |
| pricePerHour | decimal   |                                    |
| isActive     | boolean   |                                    |

### `guests`
| Columna        | Tipo      | Descripción       |
|----------------|-----------|-------------------|
| id             | uuid (PK) |                   |
| name           | varchar   |                   |
| documentNumber | varchar   | DNI/pasaporte     |
| phone          | varchar   | nullable          |
| email          | varchar   | nullable          |

### `stays`
| Columna              | Tipo        | Descripción                  |
|----------------------|-------------|------------------------------|
| id                   | uuid (PK)   |                              |
| roomId               | uuid (FK)   | → rooms                      |
| guestId              | uuid (FK)   | → guests                     |
| paymentId            | uuid (FK)   | → payments                   |
| checkInAt            | timestamptz |                              |
| reservedHours        | int         |                              |
| estimatedCheckOutAt  | timestamptz | checkInAt + reservedHours    |
| checkOutAt           | timestamptz | null mientras sigue ocupada  |
| status               | enum        | active / completed / cancelled|

### `payments`
| Columna   | Tipo      | Descripción                      |
|-----------|-----------|----------------------------------|
| id        | uuid (PK) |                                  |
| stayId    | uuid (FK) | → stays                          |
| amount    | decimal   |                                  |
| method    | enum      | cash / card / transfer           |
| reference | varchar   | número de transacción (nullable) |
| paidAt    | timestamp |                                  |

---

## API Endpoints

> Todos los endpoints requieren `Authorization: Bearer <token>` excepto los marcados con 🔓

### Auth
| Método | Ruta              | Descripción               |
|--------|-------------------|---------------------------|
| POST   | /api/auth/login   | 🔓 Login recepcionista     |
| POST   | /api/auth/register| 🔓 Registrar recepcionista |
| GET    | /api/auth/me      | Perfil del usuario actual  |

**Login request:**
```json
{ "email": "recepcion@hotel.com", "password": "123456" }
```
**Login response:**
```json
{
  "accessToken": "eyJhbGc...",
  "user": { "id": "uuid", "name": "María", "email": "..." }
}
```

### Rooms
| Método | Ruta                      | Descripción                        |
|--------|---------------------------|------------------------------------|
| GET    | /api/rooms/dashboard      | Stats + todas las habitaciones     |
| GET    | /api/rooms                | Listar habitaciones                |
| GET    | /api/rooms/:id            | Detalle de habitación              |
| POST   | /api/rooms                | Crear habitación                   |
| PATCH  | /api/rooms/:id            | Actualizar habitación              |
| PATCH  | /api/rooms/:id/status     | Cambiar estado manualmente         |

### Stays (Check-in / Check-out)
| Método | Ruta                              | Descripción                     |
|--------|-----------------------------------|---------------------------------|
| GET    | /api/stays                        | Historial (paginado)            |
| GET    | /api/stays/:id                    | Detalle de estadía              |
| GET    | /api/stays/room/:roomId/active    | Estadía activa de una habitación|
| POST   | /api/stays/check-in               | ✅ Check-in completo            |
| POST   | /api/stays/:id/check-out          | 🚪 Check-out                    |
| POST   | /api/stays/room/:roomId/cleaning-done | 🧹 Limpieza completada      |

**Check-in request:**
```json
{
  "roomId": "uuid",
  "guestName": "Carlos Mendoza",
  "documentNumber": "45678901",
  "phone": "987654321",
  "reservedHours": 4,
  "paymentMethod": "cash",
  "amount": 240
}
```

### Guests
| Método | Ruta                          | Descripción             |
|--------|-------------------------------|-------------------------|
| GET    | /api/guests                   | Listar (con ?search=)   |
| GET    | /api/guests/:id               | Detalle + historial     |
| GET    | /api/guests/document/:dni     | Buscar por documento    |
| POST   | /api/guests                   | Crear huésped           |
| PATCH  | /api/guests/:id               | Actualizar huésped      |

---

## WebSocket (tiempo real)

**Conexión:**
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/hotel', {
  auth: { token: 'Bearer eyJhbGc...' }
});
```

**Evento principal — escuchar cambios de habitación:**
```javascript
socket.on('room:status_changed', (data) => {
  // data = {
  //   roomId, roomNumber, status,
  //   stay: { guestName, checkInAt, estimatedCheckOutAt, reservedHours } | null
  // }
  updateRoomInDashboard(data);
});
```

**Flujo completo:**
1. Recepcionista A hace check-in en hab. 101
2. Backend actualiza PostgreSQL
3. Backend emite `room:status_changed` por WebSocket
4. Recepcionista B (otra computadora) recibe el evento
5. Su dashboard se actualiza en tiempo real ✨

---

## Transiciones de estado válidas

```
🟢 available → 🔴 occupied    (check-in)
🔴 occupied  → 🟡 cleaning   (check-out)
🟡 cleaning  → 🟢 available  (limpieza terminada)
```

Cualquier otra transición retorna `400 Bad Request`.

---

## Habitaciones seedadas al arrancar

```
Piso 1: 101, 102 (Suite $150/hr) | 103, 104, 105 (Doble $100/hr) | 106, 107 (Simple $60/hr)
Piso 2: 201, 202 (Suite $150/hr) | 203, 204, 205 (Doble $100/hr) | 206, 207 (Simple $60/hr)
Piso 3: 301, 302 (Suite $150/hr) | 303, 304, 305 (Doble $100/hr) | 306, 307 (Simple $60/hr)
```
