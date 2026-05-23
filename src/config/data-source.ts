
import "reflect-metadata";
import { DataSource } from "typeorm";
import path from "path";


import { Autor }    from "../entities/Autor";
import { Libro }    from "../entities/Libro";
import { Usuario }  from "../entities/Usuario";
import { Prestamo } from "../entities/Prestamo";


import { CreateInitialSchema1716000000000 } from "../migrations/1716000000000-CreateInitialSchema";

export const AppDataSource = new DataSource({
  
  type: "sqljs",

  
  location: path.join(__dirname, "../../biblioteca.db"),
  autoSave: true,

  
  entities: [Autor, Libro, Usuario, Prestamo],

 
  migrations: [CreateInitialSchema1716000000000],
  migrationsRun: false,    
  migrationsTableName: "migrations",

 
  synchronize: false,      
  logging: false,          
});
