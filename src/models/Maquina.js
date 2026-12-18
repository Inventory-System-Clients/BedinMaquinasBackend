import { DataTypes } from "sequelize";
import { sequelize } from "../database/connection.js";

const Maquina = sequelize.define(
  "Maquina",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    codigo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: "Ex: M01, M02, TK BALL",
    },
    nome: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    tipo: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: "Ex: Agarra Mais, TakeBall",
    },
    lojaId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "lojas",
        key: "id",
      },
    },
    capacidadePadrao: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 100,
      comment: "Quantidade máxima que a máquina comporta",
    },
    valorFicha: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 5.0,
      comment: "Valor em R$ de cada ficha",
    },
    fichasNecessarias: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "fichas_necessarias",
      comment: "Quantidade de fichas necessárias para liberar uma jogada",
      validate: {
        min: 1,
      },
    },
    forcaForte: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "forca_forte",
      comment: "Força forte da garra em percentual (0-100%)",
      validate: {
        min: 0,
        max: 100,
      },
    },
    forcaFraca: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "forca_fraca",
      comment: "Força fraca da garra em percentual (0-100%)",
      validate: {
        min: 0,
        max: 100,
      },
    },
    forcaPremium: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "forca_premium",
      comment: "Força premium da garra em percentual (0-100%)",
      validate: {
        min: 0,
        max: 100,
      },
    },
    jogadasPremium: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "jogadas_premium",
      comment: "Quantidade de jogadas para usar a força premium",
      validate: {
        min: 1,
      },
    },
    percentualAlertaEstoque: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
      comment: "Porcentagem mínima para alertar estoque baixo",
    },
    percentualComissao: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      defaultValue: 0,
      field: "percentual_comissao",
      comment: "Percentual de comissão sobre o lucro da máquina (0-100%)",
      validate: {
        min: 0,
        max: 100,
      },
    },
    tipoPagamentoLoja: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "comissao",
      field: "tipo_pagamento_loja",
      comment:
        "Forma de pagamento ao ponto/loja: 'comissao' (percentual sobre o lucro) ou 'aluguel' (valor fixo)",
      validate: {
        isIn: [["comissao", "aluguel"]],
      },
    },
    valorAluguel: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      field: "valor_aluguel",
      comment:
        "Valor mensal fixo de aluguel pago à loja (usado quando tipoPagamentoLoja = aluguel)",
      validate: {
        min: 0,
      },
    },
    localizacao: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "Posição dentro da loja",
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    machinePayPosId: {
      type: DataTypes.STRING(50),
      allowNull: true,
      unique: true,
      field: "machine_pay_pos_id",
      comment: "ID do POS (leitor PIX/cartão) cadastrado no painel Machine Pay",
    },
    // Trazidos da AgarraMais (tela de Movimentações / Registrar Dinheiro).
    // Colunas garantidas no boot por database/garantirColunas.js.
    geradoraDinheiro: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "geradora_dinheiro",
      comment: "Se ativo, a máquina aparece na lista do Registrar Dinheiro",
    },
    descontoAutomaticoMachinePay: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "desconto_automatico_machine_pay",
      comment: "Se ativo, sugere o Total Pré da próxima coleta descontando pulsos pagos via Machine Pay",
    },
    valorDescontoMachinePay: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      field: "valor_desconto_machine_pay",
      comment: "Valor em R$ de cada pulso/ficha liberado por pagamento na Machine Pay",
    },
    machinePayUsrId: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: "machine_pay_usr_id",
      comment: "ID da conta/cliente dona do posId no painel Machine Pay",
    },
    // Aba Machine Pay (monitor dos leitores, mesmo modelo da LK/Manda Bola).
    // Colunas garantidas no boot por database/garantirColunas.js.
    regiao: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "CAPITAL",
      validate: { isIn: [["CAPITAL", "INTERIOR"]] },
      comment: "CAPITAL ou INTERIOR: separa os offline por região no monitor Machine Pay",
    },
    horarioFuncionamento: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: "horario_funcionamento",
      comment: "Horário do ponto: offline fora dele conta como 'ponto fechado', não falha. null = 24h",
    },
  },
  {
    tableName: "maquinas",
    timestamps: true,
  }
);

export default Maquina;
