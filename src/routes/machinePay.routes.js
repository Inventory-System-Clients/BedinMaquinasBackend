import express from "express";
import {
  consultarStatusMaquinas,
  consultarFechamento,
  consultarTransacoes24h,
  descobrirUsrPorPosId,
  devolverPagamento,
  enviarCreditosMqtt,
  listarMaquinasMachinePay,
} from "../controllers/machinePayController.js";
import {
  obterResumo,
  listarMaquinasMonitor,
  rankingQuedas,
  serieDiaria,
  detalharMaquinaMonitor,
  listarEventos,
  coletarAgora,
  listarVendasMaquinaMonitor,
  enviarCreditoMaquinaMonitor,
  devolverPagamentoMonitor,
  salvarHorarioMonitor,
  salvarRegiaoMonitor,
  listarLeitoresConta,
  obterPontoMonitor,
  salvarPontoMonitor,
  fecharVendasMonitor,
  listarFechamentosMonitor,
  analiseValores,
  importarLeitoresConta,
} from "../controllers/machinePayMonitorController.js";
import {
  autenticar,
  autorizarRole,
  registrarLog,
} from "../middlewares/auth.js";

const router = express.Router();

router.use(autenticar);

// ---- Aba Machine Pay (monitor dos leitores, mesmo modelo da LK Operação / Manda Bola) ----
// Ver: ADMIN e FINANCEIRO. Mexer na máquina (crédito remoto, devolução, horário/região): só ADMIN.
const verMonitor = autorizarRole("ADMIN", "FINANCEIRO");
const soAdmin = autorizarRole("ADMIN");

router.get("/monitor/resumo", verMonitor, obterResumo);
router.get("/monitor/maquinas", verMonitor, listarMaquinasMonitor);
router.get("/monitor/maquinas/:posId", verMonitor, detalharMaquinaMonitor);
router.get("/monitor/ranking-quedas", verMonitor, rankingQuedas);
router.get("/monitor/serie-diaria", verMonitor, serieDiaria);
router.get("/monitor/eventos", verMonitor, listarEventos);
router.get("/monitor/analise-valores", verMonitor, analiseValores);
router.post("/monitor/coletar", verMonitor, coletarAgora);
router.get("/conta/leitores", verMonitor, listarLeitoresConta);
router.post(
  "/conta/leitores/importar",
  soAdmin,
  registrarLog("IMPORTAR_LEITORES_MACHINE_PAY", "Maquina"),
  importarLeitoresConta,
);

// Extrato (vendas) do leitor e relatório/fechamento do ponto
router.get("/monitor/maquinas/:posId/vendas", verMonitor, listarVendasMaquinaMonitor);
router.get("/monitor/maquinas/:posId/ponto", verMonitor, obterPontoMonitor);
router.put("/monitor/maquinas/:posId/ponto", verMonitor, salvarPontoMonitor);
router.get("/monitor/maquinas/:posId/fechamentos", verMonitor, listarFechamentosMonitor);
router.post(
  "/monitor/maquinas/:posId/fechamento",
  verMonitor,
  registrarLog("FECHAMENTO_MACHINE_PAY", "MachinePay"),
  fecharVendasMonitor,
);

// Ações que mexem na máquina de verdade
router.post(
  "/monitor/maquinas/:posId/credito",
  soAdmin,
  registrarLog("CREDITO_REMOTO_MACHINE_PAY", "MachinePay"),
  enviarCreditoMaquinaMonitor,
);
router.post(
  "/monitor/maquinas/:posId/devolucao",
  soAdmin,
  registrarLog("DEVOLUCAO_PAGAMENTO_MACHINE_PAY", "MachinePay"),
  devolverPagamentoMonitor,
);
router.put(
  "/monitor/maquinas/:posId/horario",
  soAdmin,
  registrarLog("HORARIO_FUNCIONAMENTO_MACHINE_PAY", "MachinePay"),
  salvarHorarioMonitor,
);
router.put(
  "/monitor/maquinas/:posId/regiao",
  soAdmin,
  registrarLog("REGIAO_MACHINE_PAY", "MachinePay"),
  salvarRegiaoMonitor,
);

// ---- Integração usada pelas Movimentações e pelo cadastro da máquina ----

// Consultas - ADMIN e FINANCEIRO
router.get(
  "/maquinas",
  autorizarRole("ADMIN", "FINANCEIRO"),
  listarMaquinasMachinePay,
);
router.get(
  "/status",
  autorizarRole("ADMIN", "FINANCEIRO"),
  consultarStatusMaquinas,
);
router.get(
  "/fechamento",
  autorizarRole("ADMIN", "FINANCEIRO"),
  consultarFechamento,
);
router.get(
  "/maquinas/:id/transacoes-24h",
  autorizarRole("ADMIN", "FINANCEIRO"),
  consultarTransacoes24h,
);
router.get(
  "/descobrir-usr/:posId",
  autorizarRole("ADMIN", "FINANCEIRO"),
  descobrirUsrPorPosId,
);

// Ações sensíveis (mudam o painel real) - somente ADMIN
router.post(
  "/maquinas/:id/mqtt-creditos",
  autorizarRole("ADMIN"),
  registrarLog("MACHINEPAY_CREDITAR_MANUAL", "Maquina"),
  enviarCreditosMqtt,
);
router.post(
  "/pagamentos/:idwebhook/devolver",
  autorizarRole("ADMIN"),
  registrarLog("MACHINEPAY_DEVOLVER_PAGAMENTO", "Maquina"),
  devolverPagamento,
);

export default router;
