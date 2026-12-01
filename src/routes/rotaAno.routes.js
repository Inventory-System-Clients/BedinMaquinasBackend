import express from "express";
import { autenticar, autorizarRole } from "../middlewares/auth.js";
import {
  adicionarLojas,
  alertasRotas,
  atualizarRota,
  atualizarTarefa,
  copiarRota,
  criarTarefa,
  excluirTarefa,
  listarAno,
  marcarTarefa,
  obterRota,
  ordenarLojas,
  removerLoja,
  salvarPlano,
} from "../controllers/rotaAnoController.js";

// Rotas do ano (aba Movimentações → Rotas do ano).
// Todos veem e dão check nas tarefas; planejar (datas, lojas, checklist) é do ADMIN.
const router = express.Router();
const admin = autorizarRole("ADMIN");
router.use(autenticar);

router.get("/", listarAno);
router.get("/alertas", alertasRotas);
router.put("/plano/:ano", admin, salvarPlano);

router.get("/rota/:id", obterRota);
router.patch("/rota/:id", admin, atualizarRota);
router.post("/rota/:id/lojas", admin, adicionarLojas);
router.put("/rota/:id/lojas/ordem", admin, ordenarLojas);
router.delete("/rota/:id/lojas/:lojaId", admin, removerLoja);
router.post("/rota/:id/tarefas", admin, criarTarefa);
router.post("/rota/:id/copiar", admin, copiarRota);

router.patch("/tarefa/:id", admin, atualizarTarefa);
router.delete("/tarefa/:id", admin, excluirTarefa);
router.patch("/tarefa/:id/check", marcarTarefa);

export default router;
