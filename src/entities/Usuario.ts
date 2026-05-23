
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  Unique,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Prestamo } from "./Prestamo";

@Entity("usuarios")
@Unique("uq_usuarios_email", ["email"])
export class Usuario {
 
  @PrimaryGeneratedColumn()
  id!: number;

  
  @Column({ type: "varchar", length: 150, nullable: false })
  nombre!: string;

  @Column({ type: "varchar", length: 255, nullable: false })
  email!: string;

  @Column({ type: "boolean", nullable: false, default: true })
  activo!: boolean;

  
  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

  
  @OneToMany(() => Prestamo, (prestamo) => prestamo.usuario)
  prestamos!: Prestamo[];

  toString(): string {
    return `Usuario[${this.id}] ${this.nombre} <${this.email}>`;
  }
}
