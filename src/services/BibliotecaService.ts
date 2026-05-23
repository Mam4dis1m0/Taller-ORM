
import { DataSource, Repository } from "typeorm";
import { Autor }    from "../entities/Autor";
import { Libro }    from "../entities/Libro";
import { Usuario }  from "../entities/Usuario";
import { Prestamo } from "../entities/Prestamo";

// ─────────────────────────────────────────────────────────────────────────────
// Tipos de error de dominio
// ─────────────────────────────────────────────────────────────────────────────

export class BibliotecaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BibliotecaError";
  }
}

export class SinCopiasError extends BibliotecaError {
  constructor(titulo: string) {
    super(`No hay copias disponibles de "${titulo}".`);
    this.name = "SinCopiasError";
  }
}

export class PrestamoYaDevueltoError extends BibliotecaError {
  constructor(id: number, fecha: string) {
    super(`El préstamo #${id} ya fue devuelto el ${fecha}.`);
    this.name = "PrestamoYaDevueltoError";
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// DTOs de entrada
// ─────────────────────────────────────────────────────────────────────────────

export interface RegistrarLibroDto {
  titulo: string;
  isbn: string;
  anioPublicacion: number;
  copiasDisponibles?: number;
  autorIds: number[];
}

export interface RegistrarPrestamoDto {
  libroId: number;
  usuarioId: number;
  fechaPrestamo: string;       // ISO 8601: "YYYY-MM-DD"
  fechaDevolucionEsp: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Servicio
// ─────────────────────────────────────────────────────────────────────────────

export class BibliotecaService {
  private readonly libroRepo:   Repository<Libro>;
  private readonly autorRepo:   Repository<Autor>;
  private readonly usuarioRepo: Repository<Usuario>;
  private readonly prestamoRepo: Repository<Prestamo>;

  constructor(private readonly ds: DataSource) {
    this.libroRepo    = ds.getRepository(Libro);
    this.autorRepo    = ds.getRepository(Autor);
    this.usuarioRepo  = ds.getRepository(Usuario);
    this.prestamoRepo = ds.getRepository(Prestamo);
  }

  // ── OP-1: Registrar libro con sus autores ─────────────────────────────────

  async registrarLibro(dto: RegistrarLibroDto): Promise<Libro> {
    // Validación: ISBN único (además del constraint en BD)
    const existente = await this.libroRepo.findOneBy({ isbn: dto.isbn });
    if (existente) {
      throw new BibliotecaError(`Ya existe un libro con ISBN "${dto.isbn}".`);
    }

    // Validación: copias no negativas
    const copias = dto.copiasDisponibles ?? 1;
    if (copias < 0) {
      throw new BibliotecaError("copiasDisponibles no puede ser negativo.");
    }

    // Buscar autores
    const autores = await this.autorRepo.findBy(
      dto.autorIds.map((id) => ({ id })),
    );
    const encontrados = new Set(autores.map((a) => a.id));
    const faltantes   = dto.autorIds.filter((id) => !encontrados.has(id));
    if (faltantes.length > 0) {
      throw new BibliotecaError(`Autores no encontrados: [${faltantes.join(", ")}]`);
    }

    const libro = this.libroRepo.create({
      titulo:            dto.titulo,
      isbn:              dto.isbn,
      anioPublicacion:   dto.anioPublicacion,
      copiasDisponibles: copias,
      activo:            true,
      autores,
    });

    return this.libroRepo.save(libro);
  }

  // ── OP-2: Listar libros activos con autores (sin N+1) ─────────────────────
  //
  // TypeORM resuelve el N:M en 2 queries gracias a `eager: true` en @ManyToMany.
  // Si se prefiere control explícito: usar QueryBuilder con .leftJoinAndSelect().

  async listarLibrosActivos(): Promise<Libro[]> {
    return this.libroRepo.find({
      where:  { activo: true },
      order:  { titulo: "ASC" },
      // "autores" se carga automáticamente (eager: true en la entidad)
    });
  }

  // ── OP-3: Registrar préstamo — TRANSACCIONAL (R5) ─────────────────────────

  async registrarPrestamo(dto: RegistrarPrestamoDto): Promise<Prestamo> {
    return this.ds.transaction(async (manager) => {
      // Bloquear y obtener libro
      const libro = await manager.findOneBy(Libro, { id: dto.libroId });
      if (!libro) {
        throw new BibliotecaError(`Libro id=${dto.libroId} no encontrado.`);
      }
      if (!libro.activo) {
        throw new BibliotecaError(`El libro "${libro.titulo}" no está activo.`);
      }

      // R6: Validar stock
      if (libro.copiasDisponibles <= 0) {
        throw new SinCopiasError(libro.titulo);
      }

      // Validar usuario
      const usuario = await manager.findOneBy(Usuario, { id: dto.usuarioId });
      if (!usuario) {
        throw new BibliotecaError(`Usuario id=${dto.usuarioId} no encontrado.`);
      }
      if (!usuario.activo) {
        throw new BibliotecaError(`El usuario "${usuario.nombre}" no está activo.`);
      }

      // Descontar copia — si falla aquí TypeORM hace rollback automático
      libro.copiasDisponibles -= 1;
      await manager.save(libro);

      // Crear préstamo
      const prestamo = manager.create(Prestamo, {
        libro,
        usuario,
        fechaPrestamo:      dto.fechaPrestamo,
        fechaDevolucionEsp: dto.fechaDevolucionEsp,
        fechaDevolucionReal: null,
      });
      return manager.save(prestamo);
    });
  }

  // ── OP-4: Registrar devolución — TRANSACCIONAL (R5) ──────────────────────

  async registrarDevolucion(
    prestamoId: number,
    fechaDevolucionReal?: string,
  ): Promise<Prestamo> {
    const fecha = fechaDevolucionReal ?? new Date().toISOString().split("T")[0];

    return this.ds.transaction(async (manager) => {
      const prestamo = await manager.findOne(Prestamo, {
        where:    { id: prestamoId },
        relations: ["libro"],
      });

      if (!prestamo) {
        throw new BibliotecaError(`Préstamo id=${prestamoId} no encontrado.`);
      }
      if (!prestamo.activo) {
        throw new PrestamoYaDevueltoError(prestamoId, prestamo.fechaDevolucionReal!);
      }

      // Restablecer copia — si falla aquí → rollback automático
      prestamo.libro.copiasDisponibles += 1;
      await manager.save(prestamo.libro);

      // Registrar devolución
      prestamo.fechaDevolucionReal = fecha;
      return manager.save(prestamo);
    });
  }

  // ── OP-5: Consultar préstamos activos ─────────────────────────────────────

  async listarPrestamosActivos(): Promise<Prestamo[]> {
    return this.prestamoRepo
      .createQueryBuilder("p")
      .leftJoinAndSelect("p.libro",   "libro")
      .leftJoinAndSelect("libro.autores", "autores")
      .leftJoinAndSelect("p.usuario", "usuario")
      .where("p.fecha_devolucion_real IS NULL")
      .orderBy("p.fecha_devolucion_esp", "ASC")
      .getMany();
  }
}
