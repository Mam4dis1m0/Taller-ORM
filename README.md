# 📚 Biblioteca Digital — TypeScript + TypeORM

Backend de datos para una biblioteca digital implementado con **TypeScript + TypeORM + SQLite**.

---

## Stack tecnológico

| Herramienta | Rol |
|---|---|
| TypeScript 5 | Lenguaje (tipado estático) |
| TypeORM 0.3 | ORM con decoradores |
| sql.js | SQLite en Node.js (puro JS, sin binarios nativos) |
| ts-node | Ejecución directa de TypeScript |

---

## Estructura del proyecto

```
biblioteca-digital-ts/
├── src/
│   ├── config/
│   │   └── data-source.ts        
│   ├── entities/
│   │   ├── Autor.ts                 
│   │   ├── Usuario.ts              
│   │   └── Prestamo.ts             
│   ├── migrations/
│   │   └── 1716000000000-CreateInitialSchema.ts   # Migración inicial
│   ├── services/
│   │   └── BibliotecaService.ts   
│   └── seeders/
│       └── seed.ts                 
├── demo.ts                         
├── tsconfig.json
└── package.json
```

---

## Cómo ejecutarlo

### 1. Requisitos

```bash
node --version   # >= 18
npm --version
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Cargar datos iniciales

El seed aplica las migraciones automáticamente la primera vez:

```bash
npm run seed
```

Inserta: **3 autores · 5 libros · 2 usuarios · 2 préstamos**.

### 4. Ejecutar la demo completa

```bash
npm run demo
```

Demuestra las 5 operaciones del servicio con validaciones y manejo de errores.

### 5. Comandos de migración (referencia)

```bash
# Aplicar migraciones pendientes
npm run migration:run

# Revertir la última migración
npm run migration:revert
```

---

## Diagrama Entidad-Relación

```
AUTORES               LIBRO_AUTOR              LIBROS
───────               ───────────              ──────
id PK            ←── autor_id FK               id PK
nombre               libro_id FK ──→           titulo
apellido                                        isbn          UNIQUE
nacionalidad                                    anio_publicacion
created_at                                      copias_disponibles  CHECK >= 0
updated_at                                      activo
                                                created_at
                                                updated_at
                                                    │
                                         ┌──────────┘
                                         ▼
PRESTAMOS                            USUARIOS
─────────                            ────────
id PK                                id PK
libro_id   FK → libros               nombre
usuario_id FK → usuarios             email         UNIQUE
fecha_prestamo                       activo
fecha_devolucion_esp                 created_at
fecha_devolucion_real  (nullable)    updated_at
created_at
updated_at
```

---

## Decisiones de diseño

**Sin N+1 en listado de libros**
`eager: true` en `@ManyToMany` de `Libro.autores` hace que TypeORM
cargue los autores con una segunda query (`SELECT ... WHERE libro_id IN (...)`)
en lugar de una query por libro.

**Transacciones atómicas**
`registrarPrestamo` y `registrarDevolucion` usan `DataSource.transaction(manager => ...)`.
Si cualquier operación dentro falla (incluida la actualización de stock),
TypeORM hace rollback automático de toda la transacción.

**Validaciones en dos capas**
- Base de datos: `@Check`, `@Unique`, `NOT NULL` en las entidades.
- Servicio: validaciones previas con errores de dominio tipados
  (`BibliotecaError`, `SinCopiasError`, `PrestamoYaDevueltoError`).

**Migraciones explícitas**
`synchronize: false` en el DataSource. El esquema solo cambia
a través de migraciones versionadas, lo que garantiza reproducibilidad
entre entornos (dev → staging → producción).

---

## Cambiar a PostgreSQL

En `src/config/data-source.ts` reemplaza:

```typescript
// SQLite (desarrollo)
type: "sqljs",
location: "biblioteca.db",
autoSave: true,
```

por:

```typescript
// PostgreSQL (producción)
type: "postgres",
host: "localhost",
port: 5432,
username: "user",
password: "pass",
database: "biblioteca",
```

Y agrega el driver:

```bash
npm install pg
```

---

## Cobertura de requerimientos

| Req | Implementado en |
|-----|-----------------|
| R1 — Modelado ORM | `src/entities/*.ts` |
| R2 — Relaciones N:M y N:1 | `Libro.ts` (`@ManyToMany` + `@JoinTable`), `Prestamo.ts` (`@ManyToOne`) |
| R3 — Migraciones | `src/migrations/1716000000000-CreateInitialSchema.ts` |
| R4 — 5 operaciones CRUD | `src/services/BibliotecaService.ts` |
| R5 — Transacciones | `registrarPrestamo()` y `registrarDevolucion()` con `ds.transaction()` |
| R6 — Validaciones | `@Check`, `@Unique` en entidades + guards en el servicio |
| R7 — Seeds | `src/seeders/seed.ts` |
