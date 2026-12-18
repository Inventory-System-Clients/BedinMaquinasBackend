// Cria no cadastro de máquinas os leitores Machine Pay que ainda não têm máquina no
// sistema — já com POS ID e usr preenchidos, para a aba Machine Pay mostrar loja,
// código e histórico. Roda depois de cada leitura do monitor (desligue com
// MACHINE_PAY_IMPORTAR_MAQUINAS=false) e pelo botão "Cadastrar" da aba.

import { Op } from "sequelize";
import { Loja, Maquina, MachinePayImportacao, Movimentacao } from "../models/index.js";
import {
  NOME_LOJA_PADRAO,
  codigoParaPosId,
  leitoresParaImportar,
  lojaPeloNomeDoPonto,
} from "../utils/machinePayImportacao.js";

export const importacaoAutomaticaLigada = () => process.env.MACHINE_PAY_IMPORTAR_MAQUINAS !== "false";

let emAndamento = null;

/**
 * @param {Array<{posId, usrId, nomePonto}>} leituras  leitores lidos do painel
 * @param {{ forcar?: boolean, posIds?: string[] }} opcoes  forcar = ação manual (ignora importações anteriores)
 * @returns {{ criadas: Array<{id,codigo,nome,posId,loja}>, lojaPadrao: boolean }}
 */
export function importarLeitoresComoMaquinas(leituras, opcoes = {}) {
  // Uma importação por vez: a coleta automática e o botão não criam a mesma máquina duas vezes.
  const anterior = emAndamento || Promise.resolve();
  const atual = anterior.catch(() => {}).then(() => executar(leituras, opcoes));
  emAndamento = atual.finally(() => {
    if (emAndamento === atual) emAndamento = null;
  });
  return atual;
}

async function executar(leituras, { forcar = false, posIds = null } = {}) {
  const [maquinas, importacoes] = await Promise.all([
    Maquina.findAll({ attributes: ["codigo", "machinePayPosId"], raw: true }),
    MachinePayImportacao.findAll({ attributes: ["posId"], raw: true }),
  ]);
  const candidatos = leitoresParaImportar({
    leituras,
    posIdsComMaquina: new Set(maquinas.map((m) => String(m.machinePayPosId || "").trim()).filter(Boolean)),
    posIdsJaImportados: new Set(importacoes.map((i) => i.posId)),
    forcar,
    posIds,
  });
  if (!candidatos.length) return { criadas: [], lojaPadrao: false };

  const lojas = await Loja.findAll({ where: { ativo: true }, attributes: ["id", "nome"], raw: true });
  const codigos = new Set(maquinas.map((m) => m.codigo));
  let lojaPadrao = null;
  const criadas = [];

  for (const leitor of candidatos) {
    const posId = String(leitor.posId).trim();
    let loja = lojaPeloNomeDoPonto(leitor.nomePonto, lojas);
    if (!loja) {
      if (!lojaPadrao) {
        [lojaPadrao] = await Loja.findOrCreate({
          where: { nome: NOME_LOJA_PADRAO },
          defaults: { nome: NOME_LOJA_PADRAO, ativo: true },
        });
        if (!lojaPadrao.ativo) await lojaPadrao.update({ ativo: true });
      }
      loja = lojaPadrao;
    }
    const codigo = codigoParaPosId(posId, codigos);
    try {
      const maquina = await Maquina.create({
        codigo,
        nome: (leitor.nomePonto || `Leitor ${posId}`).slice(0, 100),
        tipo: "Machine Pay",
        lojaId: loja.id,
        machinePayPosId: posId,
        machinePayUsrId: leitor.usrId || null,
        ativo: true,
      });
      codigos.add(codigo);
      await MachinePayImportacao.upsert({ posId, maquinaId: maquina.id, nomePonto: leitor.nomePonto?.slice(0, 255) || null });
      criadas.push({ id: maquina.id, codigo, nome: maquina.nome, posId, loja: loja.nome });
    } catch (error) {
      // Outro processo criou a máquina deste posId no meio do caminho: segue com os demais.
      if (error.name !== "SequelizeUniqueConstraintError") throw error;
    }
  }

  if (criadas.length) {
    console.log(`[MachinePay] ${criadas.length} leitor(es) cadastrado(s) como máquina: ${criadas.map((c) => c.codigo).join(", ")}`);
  }
  return { criadas, lojaPadrao: Boolean(lojaPadrao) };
}

/**
 * Desfaz a importação de leitores que são de outro cliente do painel (lidos quando a
 * conta ainda não estava definida). Só mexe em máquinas que a importação criou e que
 * continuam com o mesmo POS ID: sem movimentação → apaga; com movimentação → desativa
 * (o histórico fica). A loja "A definir (Machine Pay)" sai se ficar vazia.
 * @returns {Promise<number>} quantas máquinas saíram do cadastro (apagadas ou desativadas)
 */
export async function removerMaquinasDeOutraConta(posIds) {
  const importacoes = await MachinePayImportacao.findAll({ where: { posId: { [Op.in]: posIds } } });
  let removidas = 0;
  for (const importacao of importacoes) {
    const maquina = importacao.maquinaId ? await Maquina.findByPk(importacao.maquinaId) : null;
    if (maquina && String(maquina.machinePayPosId || "").trim() === importacao.posId) {
      const movimentacoes = await Movimentacao.count({ where: { maquinaId: maquina.id } });
      if (movimentacoes) {
        await maquina.update({ ativo: false });
      } else {
        try {
          await maquina.destroy();
        } catch {
          await maquina.update({ ativo: false }); // ainda referenciada em outro lugar
        }
      }
      removidas += 1;
    }
    await importacao.destroy();
  }

  const lojaPadrao = await Loja.findOne({ where: { nome: NOME_LOJA_PADRAO } });
  if (lojaPadrao && !(await Maquina.count({ where: { lojaId: lojaPadrao.id } }))) {
    await lojaPadrao.destroy().catch(() => lojaPadrao.update({ ativo: false }));
  }
  if (removidas) console.log(`[MachinePay] ${removidas} máquina(s) de outra conta tirada(s) do cadastro: ${posIds.join(", ")}`);
  return removidas;
}
