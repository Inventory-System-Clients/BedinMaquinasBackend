import { DataTypes } from "sequelize";
import { sequelize } from "../database/connection.js";

// Leitores Machine Pay que já viraram máquina no cadastro automaticamente (um registro
// por posId). Serve para a importação automática não recriar uma máquina que alguém
// apagou de propósito; o botão "Cadastrar" da aba Machine Pay ignora este registro.
const MachinePayImportacao = sequelize.define(
  "MachinePayImportacao",
  {
    posId: { type: DataTypes.STRING(50), primaryKey: true, field: "pos_id" },
    maquinaId: { type: DataTypes.UUID, allowNull: true, field: "maquina_id" },
    nomePonto: { type: DataTypes.STRING(255), allowNull: true, field: "nome_ponto" },
  },
  { tableName: "machine_pay_importacoes", underscored: true, timestamps: true },
);

export default MachinePayImportacao;
