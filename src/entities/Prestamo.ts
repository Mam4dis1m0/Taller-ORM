
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Check,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Libro }   from "./Libro";
import { Usuario } from "./Usuario";

@Entity("prestamos")
@Check(
  "ck_prestamos_fecha_valida",
  `"fecha_devolucion_esp" >= "fecha_prestamo"`,
)
@Check(
  "ck_prestamos_devolucion_real",
  `"fecha_devolucion_real" IS NULL OR "fecha_devolucion_real" >= "fecha_prestamo"`,
)
export class Prestamo {
  
  @PrimaryGeneratedColumn()
  id!: number;

  
  @ManyToOne(() => Libro, (libro) => libro.prestamos, {
    nullable: false,
    onDelete: "RESTRICT",  
  })
  @JoinColumn({ name: "libro_id" })
  libro!: Libro;

  @ManyToOne(() => Usuario, (usuario) => usuario.prestamos, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "usuario_id" })
  usuario!: Usuario;

  
  @Column({ name: "fecha_prestamo", type: "date", nullable: false })
  fechaPrestamo!: string;           // TypeORM mapea Date → string en sqljs

  @Column({ name: "fecha_devolucion_esp", type: "date", nullable: false })
  fechaDevolucionEsp!: string;

  @Column({ name: "fecha_devolucion_real", type: "date", nullable: true, default: null })
  fechaDevolucionReal!: string | null;

  
  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

 
  get activo(): boolean {
    return this.fechaDevolucionReal === null;
  }

  toString(): string {
    return `Prestamo[${this.id}] libro=${this.libro?.id} usuario=${this.usuario?.id} activo=${this.activo}`;
  }
}
