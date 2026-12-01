import { DataTypes } from "sequelize";
import { sequelize } from "../database/connection.js";

// Rotas do ano (aba Movimentações → Rotas do ano). Tabelas criadas pelo
// sequelize.sync() do server.js. Não confundir com os "roteiros" diários antigos
// (tabela roteiros): aqui é o planejamento anual de visitas às lojas.
//
// A numeração 1ª, 2ª, 3ª... não é gravada: sai da ordem das datas no ano
// (ver src/utils/rotasAno.js).

// Quantas rotas o ano terá (meta do plano). As datas marcadas ficam em rotas_ano.
export const RotaPlanoAno = sequelize.define(
  "RotaPlanoAno",
  {
    ano: { type: DataTypes.INTEGER, primaryKey: true },
    quantidade: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "rotas_ano_planos", underscored: true, timestamps: true }
);

export const RotaAno = sequelize.define(
  "RotaAno",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    ano: { type: DataTypes.INTEGER, allowNull: false },
    // Um dia só pode ter uma rota.
    data: { type: DataTypes.DATEONLY, allowNull: false, unique: true },
    observacao: { type: DataTypes.TEXT, allowNull: true },
    criadoPorId: { type: DataTypes.UUID, allowNull: true },
  },
  {
    tableName: "rotas_ano",
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ["ano"] }],
  }
);

// Lojas por onde a rota passa, na ordem de visita.
export const RotaAnoLoja = sequelize.define(
  "RotaAnoLoja",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    rotaId: { type: DataTypes.UUID, allowNull: false },
    lojaId: { type: DataTypes.UUID, allowNull: false },
    ordem: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  },
  {
    tableName: "rotas_ano_lojas",
    underscored: true,
    timestamps: true,
    indexes: [{ unique: true, fields: ["rota_id", "loja_id"] }],
  }
);

// O que fazer em cada loja da rota (checklist).
export const RotaAnoTarefa = sequelize.define(
  "RotaAnoTarefa",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    rotaId: { type: DataTypes.UUID, allowNull: false },
    lojaId: { type: DataTypes.UUID, allowNull: false },
    // ABASTECER, RETIRAR_DINHEIRO, MANUTENCAO ou OUTRO (texto livre em descricao)
    tipo: { type: DataTypes.STRING(20), allowNull: false },
    // Detalhe do que fazer (obrigatório em OUTRO; opcional nos demais).
    descricao: { type: DataTypes.STRING(200), allowNull: true },
    // Data combinada para esta tarefa. Vazia = no dia da rota (acompanha a rota se
    // a data dela mudar).
    dataPrevista: { type: DataTypes.DATEONLY, allowNull: true },
    ordem: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    concluida: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    concluidaEm: { type: DataTypes.DATE, allowNull: true },
    concluidaPorId: { type: DataTypes.UUID, allowNull: true },
    // Anotação de quem fez (ex.: "garra trocada").
    observacao: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: "rotas_ano_tarefas",
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ["rota_id"] }],
  }
);
