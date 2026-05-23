
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Libro } from "./Libro";

@Entity("autores")
export class Autor {
  @PrimaryGeneratedColumn()
  id!: number;

  
  @Column({ type: "varchar", length: 100, nullable: false })
  nombre!: string;

  @Column({ type: "varchar", length: 100, nullable: false })
  apellido!: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  nacionalidad?: string;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

 
  @ManyToMany(() => Libro, (libro) => libro.autores)
  libros!: Libro[];

  toString(): string {
    return `Autor[${this.id}] ${this.nombre} ${this.apellido}`;
  }
}
