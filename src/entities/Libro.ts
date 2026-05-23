
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  OneToMany,
  JoinTable,
  Check,
  Unique,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Autor }    from "./Autor";
import { Prestamo } from "./Prestamo";

@Entity("libros")
@Unique("uq_libros_isbn", ["isbn"])                        // R6: ISBN único
@Check("ck_libros_copias", `"copias_disponibles" >= 0`)   // R6: no negativo
@Check("ck_libros_anio", `"anio_publicacion" > 0`)
export class Libro {
  
  @PrimaryGeneratedColumn()
  id!: number;

 
  @Column({ type: "varchar", length: 255, nullable: false })
  titulo!: string;

  @Column({ type: "varchar", length: 20, nullable: false })
  isbn!: string;

  @Column({ name: "anio_publicacion", type: "int", nullable: false })
  anioPublicacion!: number;

  @Column({ name: "copias_disponibles", type: "int", nullable: false, default: 1 })
  copiasDisponibles!: number;

  @Column({ type: "boolean", nullable: false, default: true })
  activo!: boolean;

  
  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

  
  @ManyToMany(() => Autor, (autor) => autor.libros, { eager: true })
  @JoinTable({
    name: "libro_autor",
    joinColumn:        { name: "libro_id",  referencedColumnName: "id" },
    inverseJoinColumn: { name: "autor_id",  referencedColumnName: "id" },
  })
  autores!: Autor[];

  
  @OneToMany(() => Prestamo, (prestamo) => prestamo.libro)
  prestamos!: Prestamo[];

  toString(): string {
    return `Libro[${this.id}] "${this.titulo}" (${this.isbn})`;
  }
}
