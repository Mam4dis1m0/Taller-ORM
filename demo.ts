
import "reflect-metadata";
import { AppDataSource } from "./src/config/data-source";
import { BibliotecaService, BibliotecaError, SinCopiasError } from "./src/services/BibliotecaService";

function sep(titulo: string): void {
  console.log(`\n${"═".repeat(62)}`);
  console.log(`  ${titulo}`);
  console.log("═".repeat(62));
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  await AppDataSource.runMigrations();

  const svc = new BibliotecaService(AppDataSource);

  // ── OP-1: Registrar libro con autores ────────────────────────────────────
  sep("OP-1  Registrar libro con autores");

  const nuevo = await svc.registrarLibro({
    titulo:           "El otoño del patriarca",
    isbn:             "978-0-06-075984-5",
    anioPublicacion:  1975,
    copiasDisponibles: 2,
    autorIds:         [1],  // Gabriel García Márquez
  });
  console.log(`  Libro creado: ${nuevo}`);
  console.log(`  Autores: ${nuevo.autores.map((a) => `${a.nombre} ${a.apellido}`).join(", ")}`);

  // ISBN duplicado → debe fallar
  try {
    await svc.registrarLibro({ titulo: "Dup", isbn: "978-0-06-075984-5", anioPublicacion: 2000, autorIds: [1] });
  } catch (e) {
    if (e instanceof BibliotecaError)
      console.log(`  ✓ Error esperado (ISBN dup): ${e.message}`);
  }

  // ── OP-2: Listar libros activos con autores (sin N+1) ────────────────────
  sep("OP-2  Listar libros activos con autores");
  const libros = await svc.listarLibrosActivos();
  for (const l of libros) {
    const autoresStr = l.autores.map((a) => `${a.nombre} ${a.apellido}`).join(", ");
    console.log(`  [${l.id}] ${l.titulo.padEnd(40)} Copias: ${l.copiasDisponibles}  Autores: ${autoresStr}`);
  }

  // ── OP-3: Registrar préstamo (transaccional) ─────────────────────────────
  sep("OP-3  Registrar préstamo (transaccional)");
  const p1 = await svc.registrarPrestamo({
    libroId: nuevo.id, usuarioId: 1,
    fechaPrestamo: "2026-05-22", fechaDevolucionEsp: "2026-06-05",
  });
  console.log(`  Préstamo creado: ${p1}`);

  const p2 = await svc.registrarPrestamo({
    libroId: nuevo.id, usuarioId: 2,
    fechaPrestamo: "2026-05-22", fechaDevolucionEsp: "2026-06-05",
  });
  console.log(`  Segundo préstamo: ${p2}`);

  // Sin copias → SinCopiasError
  try {
    await svc.registrarPrestamo({
      libroId: nuevo.id, usuarioId: 1,
      fechaPrestamo: "2026-05-22", fechaDevolucionEsp: "2026-06-05",
    });
  } catch (e) {
    if (e instanceof SinCopiasError)
      console.log(`  ✓ Error esperado (sin copias): ${e.message}`);
  }

  // ── OP-5: Préstamos activos (antes de devolución) ─────────────────────────
  sep("OP-5  Préstamos activos (antes de devolución)");
  const activos1 = await svc.listarPrestamosActivos();
  for (const p of activos1) {
    console.log(`  Préstamo [${p.id}] "${p.libro.titulo}" → ${p.usuario.nombre}  | Vence: ${p.fechaDevolucionEsp}`);
  }

  // ── OP-4: Registrar devolución (transaccional) ────────────────────────────
  sep("OP-4  Registrar devolución (transaccional)");
  const devuelto = await svc.registrarDevolucion(p1.id, "2026-05-30");
  console.log(`  Devuelto: ${devuelto} | fechaReal=${devuelto.fechaDevolucionReal}`);

  // Segunda devolución → error
  try {
    await svc.registrarDevolucion(p1.id);
  } catch (e) {
    if (e instanceof BibliotecaError)
      console.log(`  ✓ Error esperado (ya devuelto): ${e.message}`);
  }

  // ── OP-5: Préstamos activos (después de devolución) ────────────────────────
  sep("OP-5  Préstamos activos (después de devolución)");
  const activos2 = await svc.listarPrestamosActivos();
  for (const p of activos2) {
    console.log(`  Préstamo [${p.id}] "${p.libro.titulo}" → ${p.usuario.nombre}  | Vence: ${p.fechaDevolucionEsp}`);
  }

  await AppDataSource.destroy();
  console.log("\n✅  Demo completado.\n");
}

main().catch((err) => {
  console.error("❌  Error:", err);
  process.exit(1);
});
