
import { MigrationInterface, QueryRunner, Table, TableForeignKey } from "typeorm";

export class CreateInitialSchema1716000000000 implements MigrationInterface {
  name = "CreateInitialSchema1716000000000";

  // ── UP: crear esquema completo ────────────────────────────────────────────
  public async up(queryRunner: QueryRunner): Promise<void> {

    // 1. autores (sin dependencias)
    await queryRunner.createTable(
      new Table({
        name: "autores",
        columns: [
          { name: "id",            type: "integer", isPrimary: true, isGenerated: true, generationStrategy: "increment" },
          { name: "nombre",        type: "varchar", length: "100",  isNullable: false },
          { name: "apellido",      type: "varchar", length: "100",  isNullable: false },
          { name: "nacionalidad",  type: "varchar", length: "100",  isNullable: true  },
          { name: "created_at",    type: "datetime", default: "CURRENT_TIMESTAMP" },
          { name: "updated_at",    type: "datetime", default: "CURRENT_TIMESTAMP" },
        ],
      }),
      true, // ifNotExists
    );

    // 2. usuarios (sin dependencias)
    await queryRunner.createTable(
      new Table({
        name: "usuarios",
        columns: [
          { name: "id",         type: "integer", isPrimary: true, isGenerated: true, generationStrategy: "increment" },
          { name: "nombre",     type: "varchar", length: "150",  isNullable: false },
          { name: "email",      type: "varchar", length: "255",  isNullable: false, isUnique: true },
          { name: "activo",     type: "boolean", isNullable: false, default: 1 },
          { name: "created_at", type: "datetime", default: "CURRENT_TIMESTAMP" },
          { name: "updated_at", type: "datetime", default: "CURRENT_TIMESTAMP" },
        ],
      }),
      true,
    );

    // 3. libros (sin FK aún; las restricciones CHECK van por SQL raw en SQLite)
    await queryRunner.createTable(
      new Table({
        name: "libros",
        columns: [
          { name: "id",                  type: "integer", isPrimary: true, isGenerated: true, generationStrategy: "increment" },
          { name: "titulo",              type: "varchar", length: "255",  isNullable: false },
          { name: "isbn",                type: "varchar", length: "20",   isNullable: false, isUnique: true },
          { name: "anio_publicacion",    type: "integer", isNullable: false },
          { name: "copias_disponibles",  type: "integer", isNullable: false, default: 1 },
          { name: "activo",              type: "boolean", isNullable: false, default: 1 },
          { name: "created_at",          type: "datetime", default: "CURRENT_TIMESTAMP" },
          { name: "updated_at",          type: "datetime", default: "CURRENT_TIMESTAMP" },
        ],
        checks: [
          { name: "ck_libros_copias", expression: "copias_disponibles >= 0" },
          { name: "ck_libros_anio",   expression: "anio_publicacion > 0"    },
        ],
        uniques: [{ name: "uq_libros_isbn", columnNames: ["isbn"] }],
      }),
      true,
    );

    // 4. libro_autor — tabla intermedia N:M (depende de libros y autores)
    await queryRunner.createTable(
      new Table({
        name: "libro_autor",
        columns: [
          { name: "libro_id", type: "integer", isPrimary: true },
          { name: "autor_id", type: "integer", isPrimary: true },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      "libro_autor",
      new TableForeignKey({
        name: "fk_la_libro",
        columnNames: ["libro_id"],
        referencedTableName: "libros",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      }),
    );

    await queryRunner.createForeignKey(
      "libro_autor",
      new TableForeignKey({
        name: "fk_la_autor",
        columnNames: ["autor_id"],
        referencedTableName: "autores",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      }),
    );

    // 5. prestamos — depende de libros y usuarios
    await queryRunner.createTable(
      new Table({
        name: "prestamos",
        columns: [
          { name: "id",                   type: "integer", isPrimary: true, isGenerated: true, generationStrategy: "increment" },
          { name: "libro_id",             type: "integer", isNullable: false },
          { name: "usuario_id",           type: "integer", isNullable: false },
          { name: "fecha_prestamo",       type: "date",    isNullable: false },
          { name: "fecha_devolucion_esp", type: "date",    isNullable: false },
          { name: "fecha_devolucion_real",type: "date",    isNullable: true, default: null },
          { name: "created_at",           type: "datetime", default: "CURRENT_TIMESTAMP" },
          { name: "updated_at",           type: "datetime", default: "CURRENT_TIMESTAMP" },
        ],
        checks: [
          {
            name: "ck_prestamos_fechas",
            expression: "fecha_devolucion_esp >= fecha_prestamo",
          },
          {
            name: "ck_prestamos_dev_real",
            expression: "fecha_devolucion_real IS NULL OR fecha_devolucion_real >= fecha_prestamo",
          },
        ],
        foreignKeys: [
          {
            name: "fk_prestamos_libro",
            columnNames: ["libro_id"],
            referencedTableName: "libros",
            referencedColumnNames: ["id"],
            onDelete: "RESTRICT",
          },
          {
            name: "fk_prestamos_usuario",
            columnNames: ["usuario_id"],
            referencedTableName: "usuarios",
            referencedColumnNames: ["id"],
            onDelete: "RESTRICT",
          },
        ],
      }),
      true,
    );
  }

  // ── DOWN: rollback en orden inverso ──────────────────────────────────────
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("prestamos",   true);
    await queryRunner.dropTable("libro_autor", true);
    await queryRunner.dropTable("libros",      true);
    await queryRunner.dropTable("usuarios",    true);
    await queryRunner.dropTable("autores",     true);
  }
}
