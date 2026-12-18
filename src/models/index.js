// Associação Manutencao <-> Usuario (funcionário responsável)
Manutencao.belongsTo(Usuario, { foreignKey: "funcionarioId", as: "funcionario" });
Usuario.hasMany(Manutencao, { foreignKey: "funcionarioId", as: "manutencoesResponsavel" });
// Manutencao <-> Roteiro
Manutencao.belongsTo(Roteiro, { foreignKey: "roteiroId", as: "roteiro" });
Roteiro.hasMany(Manutencao, { foreignKey: "roteiroId", as: "manutencoes" });
// Manutencao <-> Loja
Manutencao.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
Loja.hasMany(Manutencao, { foreignKey: "lojaId", as: "manutencoes" });
import Usuario from "./Usuario.js";
import Loja from "./Loja.js";
import Maquina from "./Maquina.js";
import Produto from "./Produto.js";
import Movimentacao from "./Movimentacao.js";
import MovimentacaoProduto from "./MovimentacaoProduto.js";
import LogAtividade from "./LogAtividade.js";
import UsuarioLoja from "./UsuarioLoja.js";
import EstoqueLoja from "./EstoqueLoja.js";
import MovimentacaoEstoqueLoja from "./MovimentacaoEstoqueLoja.js";
import MovimentacaoEstoqueLojaProduto from "./MovimentacaoEstoqueLojaProduto.js";
import Roteiro from "./Roteiro.js";
import RoteiroLoja from "./RoteiroLoja.js";
import Manutencao from "./Manutencao.js";
import RoteiroGasto from "./RoteiroGasto.js";
import TemplateRoteiro from "./TemplateRoteiro.js";
import ComissaoLoja from "./ComissaoLoja.js";
import AReceberLoja from "./AReceberLoja.js";
import Veiculo from "./Veiculo.js";
import MovimentacaoVeiculo from "./MovimentacaoVeiculo.js";
import CarrinhoUsuario from "./CarrinhoUsuario.js";
import DevolucaoCarrinho from "./DevolucaoCarrinho.js";
import CarrinhoItem from "./CarrinhoItem.js";
import DevolucaoCarrinhoItem from "./DevolucaoCarrinhoItem.js";
import RoteiroLocalizacao from "./RoteiroLocalizacao.js";
import { ContaBancaria, ContaFinanceira, LancamentoFinanceiro } from "./GestaoContas.js";
import { WhatsappAviso, WhatsappConfig, WhatsappDestinatario } from "./GestaoWhatsapp.js";
// Trazidos da AgarraMais (tela de Movimentações)
import AlertaMovimentacao from "./AlertaMovimentacao.js";
import GastoVariavel from "./GastoVariavel.js";
import RegistroDinheiro from "./RegistroDinheiro.js";
import MachinePayColetaPendente from "./MachinePayColetaPendente.js";
// Aba Machine Pay: monitor dos leitores (status, histórico diário, eventos), contas,
// horário/região de leitores sem máquina, contato do ponto e fechamentos.
import MachinePayStatus from "./MachinePayStatus.js";
import MachinePayDiario from "./MachinePayDiario.js";
import MachinePayEvento from "./MachinePayEvento.js";
import MachinePayConta from "./MachinePayConta.js";
import MachinePayHorario from "./MachinePayHorario.js";
import MachinePayPonto from "./MachinePayPonto.js";
import MachinePayFechamento from "./MachinePayFechamento.js";
import MachinePayImportacao from "./MachinePayImportacao.js";
import Sangria from "./Sangria.js";
import { RotaPlanoAno, RotaAno, RotaAnoLoja, RotaAnoTarefa } from "./RotaAno.js";

Loja.hasMany(Sangria, { foreignKey: "lojaId", as: "sangrias" });
Sangria.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
Usuario.hasMany(Sangria, { foreignKey: "usuarioId", as: "sangriasCriadas" });
Sangria.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });

AlertaMovimentacao.belongsTo(Maquina, { foreignKey: "maquinaId", as: "maquina" });
AlertaMovimentacao.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
AlertaMovimentacao.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });
AlertaMovimentacao.belongsTo(Usuario, { foreignKey: "resolvidoPorId", as: "resolvidoPor" });
GastoVariavel.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });
GastoVariavel.belongsTo(Veiculo, { foreignKey: "veiculoId", as: "veiculo" });
GastoVariavel.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
Usuario.hasMany(GastoVariavel, { foreignKey: "usuarioId", as: "gastosVariaveis" });
Veiculo.hasMany(GastoVariavel, { foreignKey: "veiculoId", as: "gastosVariaveis" });
import { sequelize } from "../database/connection.js";

// Associação Manutencao <-> Maquina
Manutencao.belongsTo(Maquina, { foreignKey: "maquinaId", as: "maquina" });
Maquina.hasMany(Manutencao, { foreignKey: "maquinaId", as: "manutencoes" });

// Relacionamentos de MovimentacaoVeiculo
MovimentacaoVeiculo.belongsTo(Veiculo, {
  as: "veiculo",
  foreignKey: "veiculoId",
});
MovimentacaoVeiculo.belongsTo(Usuario, {
  as: "usuario",
  foreignKey: "usuarioId",
});

// Relacionamentos
MovimentacaoEstoqueLoja.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
Loja.hasMany(MovimentacaoEstoqueLoja, {
  foreignKey: "lojaId",
  as: "movimentacoesEstoque",
});

MovimentacaoEstoqueLoja.belongsTo(Usuario, {
  foreignKey: "usuarioId",
  as: "usuario",
});
Usuario.hasMany(MovimentacaoEstoqueLoja, {
  foreignKey: "usuarioId",
  as: "movimentacoesEstoque",
});

// Loja -> Máquinas
Loja.hasMany(Maquina, { foreignKey: "lojaId", as: "maquinas" });
Maquina.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });

// Máquina -> Movimentações
Maquina.hasMany(Movimentacao, { foreignKey: "maquinaId", as: "movimentacoes" });
Movimentacao.belongsTo(Maquina, { foreignKey: "maquinaId", as: "maquina" });

// Usuário -> Movimentações
Usuario.hasMany(Movimentacao, { foreignKey: "usuarioId", as: "movimentacoes" });
Movimentacao.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });

// Movimentação <-> Produtos (many-to-many)
Movimentacao.belongsToMany(Produto, {
  through: MovimentacaoProduto,
  foreignKey: "movimentacaoId",
  otherKey: "produtoId",
  as: "produtos",
});

Produto.belongsToMany(Movimentacao, {
  through: MovimentacaoProduto,
  foreignKey: "produtoId",
  otherKey: "movimentacaoId",
  as: "movimentacoes",
});

// Acesso direto à tabela intermediária
Movimentacao.hasMany(MovimentacaoProduto, {
  foreignKey: "movimentacaoId",
  as: "detalhesProdutos",
});
MovimentacaoProduto.belongsTo(Movimentacao, { foreignKey: "movimentacaoId" });
MovimentacaoProduto.belongsTo(Produto, {
  foreignKey: "produtoId",
  as: "produto",
});

// Usuário -> Logs
Usuario.hasMany(LogAtividade, { foreignKey: "usuarioId", as: "logs" });
LogAtividade.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });

// Usuário <-> Lojas (RBAC - many-to-many)
Usuario.belongsToMany(Loja, {
  through: UsuarioLoja,
  foreignKey: "usuarioId",
  otherKey: "lojaId",
  as: "lojasPermitidas",
});

Loja.belongsToMany(Usuario, {
  through: UsuarioLoja,
  foreignKey: "lojaId",
  otherKey: "usuarioId",
  as: "usuariosPermitidos",
});

// Acesso direto à tabela UsuarioLoja
Usuario.hasMany(UsuarioLoja, {
  foreignKey: "usuarioId",
  as: "permissoesLojas",
});
Loja.hasMany(UsuarioLoja, { foreignKey: "lojaId", as: "permissoesUsuarios" });
UsuarioLoja.belongsTo(Usuario, { foreignKey: "usuarioId" });
UsuarioLoja.belongsTo(Loja, { foreignKey: "lojaId" });

// Loja <-> Produtos (Estoque - many-to-many)
Loja.belongsToMany(Produto, {
  through: EstoqueLoja,
  foreignKey: "lojaId",
  otherKey: "produtoId",
  as: "estoqueProdutos",
});

Produto.belongsToMany(Loja, {
  through: EstoqueLoja,
  foreignKey: "produtoId",
  otherKey: "lojaId",
  as: "estoqueLoja",
});

// Relacionamento MovimentacaoEstoqueLoja <-> Produto
MovimentacaoEstoqueLoja.hasMany(MovimentacaoEstoqueLojaProduto, {
  foreignKey: "movimentacaoEstoqueLojaId",
  as: "produtosEnviados",
});
MovimentacaoEstoqueLojaProduto.belongsTo(MovimentacaoEstoqueLoja, {
  foreignKey: "movimentacaoEstoqueLojaId",
  as: "movimentacao",
});
MovimentacaoEstoqueLojaProduto.belongsTo(Produto, {
  foreignKey: "produtoId",
  as: "produto",
});
Loja.hasMany(EstoqueLoja, {
  foreignKey: "lojaId",
  as: "estoques",
});
Produto.hasMany(EstoqueLoja, {
  foreignKey: "produtoId",
  as: "estoquesEmLojas",
});
EstoqueLoja.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
EstoqueLoja.belongsTo(Produto, { foreignKey: "produtoId", as: "produto" });

// Roteiro -> Usuário (Funcionário)
Roteiro.belongsTo(Usuario, { foreignKey: "funcionarioId", as: "funcionario" });
Usuario.hasMany(Roteiro, { foreignKey: "funcionarioId", as: "roteiros" });

// Roteiro <-> Lojas (many-to-many)
Roteiro.belongsToMany(Loja, {
  through: RoteiroLoja,
  foreignKey: "roteiroId",
  otherKey: "lojaId",
  as: "lojas",
});

Loja.belongsToMany(Roteiro, {
  through: RoteiroLoja,
  foreignKey: "lojaId",
  otherKey: "roteiroId",
  as: "roteiros",
});

// Acesso direto à tabela RoteiroLoja
Roteiro.hasMany(RoteiroLoja, { foreignKey: "roteiroId", as: "roteirosLojas" });
RoteiroLoja.belongsTo(Roteiro, { foreignKey: "roteiroId", as: "roteiro" });
RoteiroLoja.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });

// Roteiro -> Gastos
Roteiro.hasMany(RoteiroGasto, { foreignKey: "roteiroId", as: "gastos" });
RoteiroGasto.belongsTo(Roteiro, { foreignKey: "roteiroId", as: "roteiro" });

// Roteiro -> Localizacoes em tempo real
Roteiro.hasMany(RoteiroLocalizacao, { foreignKey: "roteiroId", as: "localizacoes" });
RoteiroLocalizacao.belongsTo(Roteiro, { foreignKey: "roteiroId", as: "roteiro" });
Usuario.hasMany(RoteiroLocalizacao, { foreignKey: "usuarioId", as: "localizacoesRoteiros" });
RoteiroLocalizacao.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });

// Movimentação -> Roteiro
Movimentacao.belongsTo(Roteiro, { foreignKey: "roteiroId", as: "roteiro" });
Roteiro.hasMany(Movimentacao, { foreignKey: "roteiroId", as: "movimentacoes" });

// ComissaoLoja -> Loja
ComissaoLoja.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
Loja.hasMany(ComissaoLoja, { foreignKey: "lojaId", as: "comissoes" });

// ComissaoLoja -> Roteiro (opcional)
ComissaoLoja.belongsTo(Roteiro, { foreignKey: "roteiroId", as: "roteiro" });
Roteiro.hasMany(ComissaoLoja, { foreignKey: "roteiroId", as: "comissoes" });

// À Receber por Loja (associações únicas)
AReceberLoja.belongsTo(Loja, { foreignKey: "lojaId", as: "loja" });
AReceberLoja.belongsTo(Roteiro, { foreignKey: "roteiroId", as: "roteiro" });
Loja.hasMany(AReceberLoja, { foreignKey: "lojaId", as: "areceber" });
Roteiro.hasMany(AReceberLoja, { foreignKey: "roteiroId", as: "lojasAReceber" });

// CarrinhoUsuario -> Usuario
CarrinhoUsuario.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });
Usuario.hasMany(CarrinhoUsuario, { foreignKey: "usuarioId", as: "carrinhos" });

// DevolucaoCarrinho -> CarrinhoUsuario
DevolucaoCarrinho.belongsTo(CarrinhoUsuario, { foreignKey: "carrinhoId", as: "carrinho" });
CarrinhoUsuario.hasMany(DevolucaoCarrinho, { foreignKey: "carrinhoId", as: "devolucoes" });

// DevolucaoCarrinho -> Usuario
DevolucaoCarrinho.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });
Usuario.hasMany(DevolucaoCarrinho, { foreignKey: "usuarioId", as: "devolucoes" });

// CarrinhoItem -> CarrinhoUsuario
CarrinhoItem.belongsTo(CarrinhoUsuario, { foreignKey: "carrinhoId", as: "carrinho" });
CarrinhoUsuario.hasMany(CarrinhoItem, { foreignKey: "carrinhoId", as: "itens" });

// CarrinhoItem -> Produto
CarrinhoItem.belongsTo(Produto, { foreignKey: "produtoId", as: "produto" });
Produto.hasMany(CarrinhoItem, { foreignKey: "produtoId", as: "carrinhoItens" });

// DevolucaoCarrinhoItem -> DevolucaoCarrinho
DevolucaoCarrinhoItem.belongsTo(DevolucaoCarrinho, { foreignKey: "devolucaoId", as: "devolucao" });
DevolucaoCarrinho.hasMany(DevolucaoCarrinhoItem, { foreignKey: "devolucaoId", as: "itens" });

// DevolucaoCarrinhoItem -> Produto
DevolucaoCarrinhoItem.belongsTo(Produto, { foreignKey: "produtoId", as: "produto" });
Produto.hasMany(DevolucaoCarrinhoItem, { foreignKey: "produtoId", as: "devolucaoItens" });

// Gestão de contas (Financeiro → Gestão de Contas). Sem constraint no banco: arquivar
// conta bancária ou excluir usuário não pode travar o histórico financeiro.
ContaFinanceira.belongsTo(ContaBancaria, { foreignKey: "contaBancariaId", as: "contaBancaria", constraints: false });
ContaFinanceira.belongsTo(Usuario, { foreignKey: "criadoPorId", as: "criadoPor", constraints: false });
LancamentoFinanceiro.belongsTo(ContaBancaria, { foreignKey: "contaBancariaId", as: "contaBancaria", constraints: false });
WhatsappAviso.belongsTo(ContaFinanceira, { foreignKey: "contaId", as: "conta", constraints: false });
WhatsappAviso.belongsTo(WhatsappDestinatario, { foreignKey: "destinatarioId", as: "destinatario", constraints: false });
LancamentoFinanceiro.belongsTo(Usuario, { foreignKey: "criadoPorId", as: "criadoPor", constraints: false });

// Rotas do ano. Sem constraint no banco (a exclusão é feita pelo controller, em
// transação): excluir loja ou usuário não pode travar o histórico das rotas.
RotaAno.hasMany(RotaAnoLoja, { foreignKey: "rotaId", as: "lojas", constraints: false });
RotaAno.hasMany(RotaAnoTarefa, { foreignKey: "rotaId", as: "tarefas", constraints: false });
RotaAnoLoja.belongsTo(Loja, { foreignKey: "lojaId", as: "loja", constraints: false });
RotaAnoTarefa.belongsTo(Usuario, { foreignKey: "concluidaPorId", as: "concluidaPor", constraints: false });

export {
  RotaPlanoAno,
  RotaAno,
  RotaAnoLoja,
  RotaAnoTarefa,
  AlertaMovimentacao,
  GastoVariavel,
  RegistroDinheiro,
  MachinePayColetaPendente,
  MachinePayStatus,
  MachinePayDiario,
  MachinePayEvento,
  MachinePayConta,
  MachinePayHorario,
  MachinePayPonto,
  MachinePayFechamento,
  MachinePayImportacao,
  Sangria,
  ContaBancaria,
  ContaFinanceira,
  LancamentoFinanceiro,
  WhatsappAviso,
  WhatsappConfig,
  WhatsappDestinatario,
  Usuario,
  Loja,
  Maquina,
  Produto,
  Movimentacao,
  MovimentacaoProduto,
  CarrinhoItem,
  DevolucaoCarrinhoItem,
  LogAtividade,
  UsuarioLoja,
  EstoqueLoja,
  MovimentacaoEstoqueLoja,
  MovimentacaoEstoqueLojaProduto,
  Roteiro,
  RoteiroLoja,
  RoteiroGasto,
  TemplateRoteiro,
  ComissaoLoja,
  AReceberLoja,
  Veiculo,
  MovimentacaoVeiculo,
  Manutencao,
  CarrinhoUsuario,
  DevolucaoCarrinho,
  RoteiroLocalizacao,
  sequelize, // <-- exporta a conexão
};
