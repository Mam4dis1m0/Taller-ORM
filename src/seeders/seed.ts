
import "reflect-metadata";
import { AppDataSource } from "../config/data-source";
import { Autor }    from "../entities/Autor";
import { Libro }    from "../entities/Libro";
import { Usuario }  from "../entities/Usuario";
import { Prestamo } from "../entities/Prestamo";

async function runSeed(): Promise<void> {
  await AppDataSource.initialize();
  await AppDataSource.runMigrations();   

  const autorRepo   = AppDataSource.getRepository(Autor);
  const libroRepo   = AppDataSource.getRepository(Libro);
  const usuarioRepo = AppDataSource.getRepository(Usuario);
  const prestamoRepo = AppDataSource.getRepository(Prestamo);

  console.log("🌱  Iniciando seed...\n");

  // ── 1. Autores ──────────────────────────────────────────────────────────
  const gabriel = autorRepo.create({ nombre: "Gabriel",    apellido: "García Márquez", nacionalidad: "Colombiana" });
  const jorge   = autorRepo.create({ nombre: "Jorge Luis", apellido: "Borges",         nacionalidad: "Argentina"  });
  const isabel  = autorRepo.create({ nombre: "Isabel",     apellido: "Allende",        nacionalidad: "Chilena"    });
  await autorRepo.save([gabriel, jorge, isabel]);
  console.log(`  ✓ Autores: ${gabriel.nombre}, ${jorge.nombre}, ${isabel.nombre}`);

  // ── 2. Libros (con autores) ──────────────────────────────────────────────
  const cienAnios = libroRepo.create({
    titulo: "Cien años de soledad", isbn: "978-0-06-088328-7",
    anioPublicacion: 1967, copiasDisponibles: 3, activo: true, autores: [gabriel],
  });
  const amorTiempos = libroRepo.create({
    titulo: "El amor en los tiempos del cólera", isbn: "978-0-307-38953-1",
    anioPublicacion: 1985, copiasDisponibles: 2, activo: true, autores: [gabriel],
  });
  const ficciones = libroRepo.create({
    titulo: "Ficciones", isbn: "978-0-8021-3030-9",
    anioPublicacion: 1944, copiasDisponibles: 4, activo: true, autores: [jorge],
  });
  const aleph = libroRepo.create({
    titulo: "El Aleph", isbn: "978-0-14-028683-7",
    anioPublicacion: 1949, copiasDisponibles: 2, activo: true, autores: [jorge],
  });
  const casaEspiritus = libroRepo.create({
    titulo: "La casa de los espíritus", isbn: "978-1-5011-4913-3",
    anioPublicacion: 1982, copiasDisponibles: 5, activo: true, autores: [isabel],
  });
  await libroRepo.save([cienAnios, amorTiempos, ficciones, aleph, casaEspiritus]);
  console.log("  ✓ Libros: 5 libros creados con sus autores");

  // ── 3. Usuarios ──────────────────────────────────────────────────────────
  const ana    = usuarioRepo.create({ nombre: "Ana Martínez",      email: "ana.martinez@email.com",    activo: true });
  const carlos = usuarioRepo.create({ nombre: "Carlos Rodríguez",  email: "carlos.rodriguez@email.com", activo: true });
  await usuarioRepo.save([ana, carlos]);
  console.log(`  ✓ Usuarios: ${ana.nombre}, ${carlos.nombre}`);

  // ── 4. Préstamos ─────────────────────────────────────────────────────────
  const p1 = prestamoRepo.create({
    libro: cienAnios, usuario: ana,
    fechaPrestamo: "2026-05-01", fechaDevolucionEsp: "2026-05-15", fechaDevolucionReal: null,
  });
  cienAnios.copiasDisponibles -= 1;

  const p2 = prestamoRepo.create({
    libro: ficciones, usuario: carlos,
    fechaPrestamo: "2026-05-10", fechaDevolucionEsp: "2026-05-24", fechaDevolucionReal: null,
  });
  ficciones.copiasDisponibles -= 1;

  await libroRepo.save([cienAnios, ficciones]);
  await prestamoRepo.save([p1, p2]);
  console.log("  ✓ Préstamos: 2 préstamos activos creados");

  await AppDataSource.destroy();
  console.log("\n✅  Seed completado.");
}

runSeed().catch((err) => {
  console.error("❌  Error en seed:", err);
  process.exit(1);
});
