import { Op } from "sequelize";
import {
  Loja,
  RotaAno,
  RotaAnoLoja,
  RotaAnoTarefa,
  RotaPlanoAno,
  Usuario,
  sequelize,
} from "../models/index.js";
import {
  TIPOS_TAREFA,
  dataEfetiva,
  dataValida,
  dentroDaJanela,
  deslocarDataPrevista,
  diasEntre,
  hojeSaoPaulo,
  janelaDaRota,
  resumoRota,
  situacaoTarefa,
  somarDias,
  validarPlano,
} from "../utils/rotasAno.js";

// Rotas do ano (aba Movimentações → Rotas do ano): plano anual de visitas, com o
// checklist do que fazer em cada loja. Regras de data em src/utils/rotasAno.js.

class ErroRota extends Error {
  constructor(status, mensagem, extra = {}) {
    super(mensagem);
    this.status = status;
    this.extra = extra;
  }
}

const acao = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error instanceof ErroRota) {
      return res.status(error.status).json({ error: error.message, ...error.extra });
    }
    if (error?.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ error: "Já existe uma rota nesse dia." });
    }
    console.error("[rotas-ano]", error);
    return res.status(500).json({ error: "Erro ao processar as rotas do ano." });
  }
};

const NOMES_TIPO = {
  ABASTECER: "Abastecer",
  RETIRAR_DINHEIRO: "Retirar dinheiro",
  MANUTENCAO: "Manutenção",
  OUTRO: "Outra tarefa",
};

const formatarData = (texto) => texto.split("-").reverse().join("/");

// --- Leitura e montagem das respostas ---

async function carregarRotasDoAno(ano, transaction) {
  return RotaAno.findAll({
    where: { ano },
    include: [
      { model: RotaAnoLoja, as: "lojas", include: [{ model: Loja, as: "loja", attributes: ["id", "nome", "cidade", "zona"] }] },
      { model: RotaAnoTarefa, as: "tarefas", include: [{ model: Usuario, as: "concluidaPor", attributes: ["id", "nome"] }] },
    ],
    order: [["data", "ASC"]],
    transaction,
  });
}

const ordemTipo = (tipo) => {
  const i = TIPOS_TAREFA.indexOf(tipo);
  return i === -1 ? TIPOS_TAREFA.length : i;
};

function serializarRota(rota, indice, rotas, hoje) {
  const datas = rotas.map((r) => r.data);
  const janela = janelaDaRota(datas, rota.data);
  const tarefas = [...(rota.tarefas || [])].sort(
    (a, b) => ordemTipo(a.tipo) - ordemTipo(b.tipo) || a.ordem - b.ordem || new Date(a.createdAt) - new Date(b.createdAt),
  );
  const tarefasJson = tarefas.map((t) => ({
    id: t.id,
    lojaId: t.lojaId,
    tipo: t.tipo,
    descricao: t.descricao,
    dataPrevista: t.dataPrevista,
    dataEfetiva: dataEfetiva(t, rota.data),
    situacao: situacaoTarefa(t, rota.data, hoje),
    // A rota mudou de data depois que a tarefa foi combinada e ela ficou fora do período.
    foraDaJanela: t.dataPrevista ? !dentroDaJanela(t.dataPrevista, janela) : false,
    concluida: t.concluida,
    concluidaEm: t.concluidaEm,
    concluidaPor: t.concluidaPor ? { id: t.concluidaPor.id, nome: t.concluidaPor.nome } : null,
    observacao: t.observacao,
  }));
  const lojas = [...(rota.lojas || [])]
    .sort((a, b) => a.ordem - b.ordem || new Date(a.createdAt) - new Date(b.createdAt))
    .map((rl) => ({
      lojaId: rl.lojaId,
      nome: rl.loja?.nome || "Loja removida",
      cidade: rl.loja?.cidade || null,
      zona: rl.loja?.zona || null,
      tarefas: tarefasJson.filter((t) => t.lojaId === rl.lojaId),
    }));
  return {
    id: rota.id,
    ano: rota.ano,
    data: rota.data,
    numero: indice + 1,
    observacao: rota.observacao,
    intervaloDias: indice > 0 ? diasEntre(rotas[indice - 1].data, rota.data) : null,
    janela,
    resumo: resumoRota(rota.data, tarefas, hoje),
    lojas,
  };
}

async function respostaAno(ano, transaction) {
  const hoje = hojeSaoPaulo();
  const [plano, rotas] = await Promise.all([
    RotaPlanoAno.findByPk(ano, { transaction }),
    carregarRotasDoAno(ano, transaction),
  ]);
  return {
    ano,
    hoje,
    quantidade: plano?.quantidade ?? null,
    rotas: rotas.map((r, i) => serializarRota(r, i, rotas, hoje)),
  };
}

async function respostaRota(id) {
  const rota = await RotaAno.findByPk(id, { attributes: ["id", "ano"] });
  if (!rota) throw new ErroRota(404, "Rota não encontrada.");
  const hoje = hojeSaoPaulo();
  const [plano, rotas] = await Promise.all([RotaPlanoAno.findByPk(rota.ano), carregarRotasDoAno(rota.ano)]);
  const indice = rotas.findIndex((r) => r.id === id);
  const vizinha = (r, i) => (r ? { id: r.id, numero: i + 1, data: r.data } : null);
  return {
    hoje,
    rota: serializarRota(rotas[indice], indice, rotas, hoje),
    anterior: vizinha(rotas[indice - 1], indice - 1),
    proxima: vizinha(rotas[indice + 1], indice + 1),
    totalNoAno: rotas.length,
    quantidadePlano: plano?.quantidade ?? null,
  };
}

async function buscarRota(id, transaction) {
  const rota = await RotaAno.findByPk(id, { transaction });
  if (!rota) throw new ErroRota(404, "Rota não encontrada.");
  return rota;
}

async function janelaAtual(rota, transaction) {
  const outras = await RotaAno.findAll({ where: { ano: rota.ano }, attributes: ["data"], transaction });
  return janelaDaRota(outras.map((r) => r.data), rota.data);
}

// Normaliza e confere a data combinada de uma tarefa. Igual ao dia da rota = sem
// data combinada (a tarefa acompanha a rota se a data dela mudar).
function conferirDataPrevista(valor, rota, janela) {
  if (valor === undefined) return undefined;
  if (valor === null || valor === "") return null;
  if (!dataValida(valor)) throw new ErroRota(400, "Data combinada inválida.");
  if (!dentroDaJanela(valor, janela)) {
    const ate = janela.fim ? ` até ${formatarData(janela.fim)} (véspera da rota seguinte)` : " em diante";
    throw new ErroRota(400, `A data combinada tem de ser de ${formatarData(janela.inicio)}${ate}.`);
  }
  return valor === rota.data ? null : valor;
}

function conferirDescricao(tipo, descricao) {
  const texto = typeof descricao === "string" ? descricao.trim() : "";
  if (texto.length > 200) throw new ErroRota(400, "O texto da tarefa pode ter no máximo 200 caracteres.");
  if (tipo === "OUTRO" && !texto) throw new ErroRota(400, "Escreva o que deve ser feito.");
  return texto || null;
}

// --- Plano do ano ---

export const listarAno = acao(async (req, res) => {
  const ano = req.query.ano ? Number(req.query.ano) : Number(hojeSaoPaulo().slice(0, 4));
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) throw new ErroRota(400, "Ano inválido.");
  res.json(await respostaAno(ano));
});

// Salva a quantidade de rotas e as datas marcadas no calendário. Datas que
// continuam marcadas mantêm a rota (e as tarefas); datas desmarcadas apagam a rota.
export const salvarPlano = acao(async (req, res) => {
  const validado = validarPlano({ ano: req.params.ano, quantidade: req.body?.quantidade, datas: req.body?.datas });
  if (validado.erro) throw new ErroRota(400, validado.erro);
  const ano = Number(req.params.ano);
  const { quantidade, datas } = validado;

  const resposta = await sequelize.transaction(async (transaction) => {
    const existentes = await RotaAno.findAll({ where: { ano }, order: [["data", "ASC"]], transaction });
    const removidas = existentes
      .map((r, i) => ({ rota: r, numero: i + 1 }))
      .filter(({ rota }) => !datas.includes(rota.data));

    if (removidas.length) {
      const ids = removidas.map((r) => r.rota.id);
      const tarefas = await RotaAnoTarefa.findAll({ where: { rotaId: ids }, attributes: ["rotaId", "concluida"], transaction });
      const comTarefas = removidas
        .map(({ rota, numero }) => {
          const daRota = tarefas.filter((t) => t.rotaId === rota.id);
          return { numero, data: rota.data, tarefas: daRota.length, feitas: daRota.filter((t) => t.concluida).length };
        })
        .filter((r) => r.tarefas > 0);
      if (comTarefas.length && req.body?.confirmarRemocao !== true) {
        throw new ErroRota(409, "Algumas rotas desmarcadas já têm tarefas planejadas.", {
          precisaConfirmar: true,
          removidas: comTarefas,
        });
      }
      await RotaAnoTarefa.destroy({ where: { rotaId: ids }, transaction });
      await RotaAnoLoja.destroy({ where: { rotaId: ids }, transaction });
      await RotaAno.destroy({ where: { id: ids }, transaction });
    }

    const jaExistem = new Set(existentes.map((r) => r.data));
    const novas = datas.filter((d) => !jaExistem.has(d));
    if (novas.length) {
      await RotaAno.bulkCreate(
        novas.map((data) => ({ ano, data, criadoPorId: req.usuario.id })),
        { transaction },
      );
    }
    await RotaPlanoAno.upsert({ ano, quantidade }, { transaction });
    return respostaAno(ano, transaction);
  });
  res.json(resposta);
});

// --- Uma rota ---

export const obterRota = acao(async (req, res) => {
  res.json(await respostaRota(req.params.id));
});

export const atualizarRota = acao(async (req, res) => {
  const rota = await buscarRota(req.params.id);
  const { data, observacao } = req.body || {};
  if (data !== undefined && data !== rota.data) {
    if (!dataValida(data)) throw new ErroRota(400, "Data inválida.");
    if (!data.startsWith(`${rota.ano}-`)) {
      throw new ErroRota(400, `A rota é do plano de ${rota.ano}: escolha um dia desse ano.`);
    }
    const ocupada = await RotaAno.findOne({ where: { data, id: { [Op.ne]: rota.id } } });
    if (ocupada) throw new ErroRota(409, `Já existe uma rota em ${formatarData(data)}.`);
    rota.data = data;
  }
  if (observacao !== undefined) {
    const texto = typeof observacao === "string" ? observacao.trim() : "";
    rota.observacao = texto || null;
  }
  await rota.save();
  res.json(await respostaRota(rota.id));
});

// --- Lojas da rota ---

export const adicionarLojas = acao(async (req, res) => {
  const rota = await buscarRota(req.params.id);
  const lojaIds = [...new Set(Array.isArray(req.body?.lojaIds) ? req.body.lojaIds.map(String) : [])];
  if (!lojaIds.length) throw new ErroRota(400, "Escolha ao menos uma loja.");
  const lojas = await Loja.findAll({ where: { id: lojaIds }, attributes: ["id"] });
  if (lojas.length !== lojaIds.length) throw new ErroRota(400, "Loja não encontrada.");

  await sequelize.transaction(async (transaction) => {
    const atuais = await RotaAnoLoja.findAll({ where: { rotaId: rota.id }, transaction });
    const presentes = new Set(atuais.map((l) => l.lojaId));
    let ordem = atuais.reduce((m, l) => Math.max(m, l.ordem), -1);
    const novas = lojaIds.filter((id) => !presentes.has(id)).map((lojaId) => ({ rotaId: rota.id, lojaId, ordem: ++ordem }));
    if (novas.length) await RotaAnoLoja.bulkCreate(novas, { transaction });
  });
  res.json(await respostaRota(rota.id));
});

export const removerLoja = acao(async (req, res) => {
  const rota = await buscarRota(req.params.id);
  const { lojaId } = req.params;
  await sequelize.transaction(async (transaction) => {
    const tarefas = await RotaAnoTarefa.findAll({ where: { rotaId: rota.id, lojaId }, transaction });
    const feitas = tarefas.filter((t) => t.concluida).length;
    if (feitas && req.query.confirmar !== "true") {
      throw new ErroRota(409, `Esta loja tem ${feitas} tarefa(s) já feita(s) nesta rota. Remover apaga esse histórico.`, {
        precisaConfirmar: true,
      });
    }
    await RotaAnoTarefa.destroy({ where: { rotaId: rota.id, lojaId }, transaction });
    await RotaAnoLoja.destroy({ where: { rotaId: rota.id, lojaId }, transaction });
  });
  res.json(await respostaRota(rota.id));
});

export const ordenarLojas = acao(async (req, res) => {
  const rota = await buscarRota(req.params.id);
  const lojaIds = Array.isArray(req.body?.lojaIds) ? req.body.lojaIds.map(String) : [];
  await sequelize.transaction(async (transaction) => {
    const atuais = await RotaAnoLoja.findAll({ where: { rotaId: rota.id }, transaction });
    const mesmas =
      lojaIds.length === atuais.length &&
      new Set(lojaIds).size === lojaIds.length &&
      atuais.every((l) => lojaIds.includes(l.lojaId));
    if (!mesmas) throw new ErroRota(400, "A nova ordem precisa ter exatamente as lojas da rota. Recarregue a página.");
    for (const l of atuais) {
      const ordem = lojaIds.indexOf(l.lojaId);
      if (l.ordem !== ordem) await l.update({ ordem }, { transaction });
    }
  });
  res.json(await respostaRota(rota.id));
});

// --- Tarefas ---

export const criarTarefa = acao(async (req, res) => {
  const rota = await buscarRota(req.params.id);
  const { lojaId, tipo } = req.body || {};
  if (!TIPOS_TAREFA.includes(tipo)) throw new ErroRota(400, "Tipo de tarefa inválido.");
  if (!lojaId) throw new ErroRota(400, "Informe a loja.");
  const descricao = conferirDescricao(tipo, req.body?.descricao);
  const janela = await janelaAtual(rota);
  const dataPrevista = conferirDataPrevista(req.body?.dataPrevista, rota, janela) ?? null;

  await sequelize.transaction(async (transaction) => {
    const naRota = await RotaAnoLoja.findOne({ where: { rotaId: rota.id, lojaId }, transaction });
    if (!naRota) {
      // Tarefa para uma loja que ainda não está na rota: a loja entra junto.
      const loja = await Loja.findByPk(lojaId, { attributes: ["id"], transaction });
      if (!loja) throw new ErroRota(400, "Loja não encontrada.");
      const ultima = await RotaAnoLoja.max("ordem", { where: { rotaId: rota.id }, transaction });
      await RotaAnoLoja.create({ rotaId: rota.id, lojaId, ordem: (ultima ?? -1) + 1 }, { transaction });
    }
    const existentes = await RotaAnoTarefa.findAll({ where: { rotaId: rota.id, lojaId, tipo }, transaction });
    const repetida =
      tipo === "OUTRO"
        ? existentes.some((t) => (t.descricao || "").toLowerCase() === descricao.toLowerCase())
        : existentes.length > 0;
    if (repetida) throw new ErroRota(409, `"${tipo === "OUTRO" ? descricao : NOMES_TIPO[tipo]}" já está no checklist desta loja.`);
    await RotaAnoTarefa.create(
      { rotaId: rota.id, lojaId, tipo, descricao, dataPrevista, ordem: existentes.length },
      { transaction },
    );
  });
  res.status(201).json(await respostaRota(rota.id));
});

export const atualizarTarefa = acao(async (req, res) => {
  const tarefa = await RotaAnoTarefa.findByPk(req.params.id);
  if (!tarefa) throw new ErroRota(404, "Tarefa não encontrada.");
  const rota = await buscarRota(tarefa.rotaId);
  const { descricao, dataPrevista } = req.body || {};
  if (descricao !== undefined) tarefa.descricao = conferirDescricao(tarefa.tipo, descricao);
  if (dataPrevista !== undefined) {
    tarefa.dataPrevista = conferirDataPrevista(dataPrevista, rota, await janelaAtual(rota));
  }
  await tarefa.save();
  res.json(await respostaRota(rota.id));
});

export const excluirTarefa = acao(async (req, res) => {
  const tarefa = await RotaAnoTarefa.findByPk(req.params.id);
  if (!tarefa) throw new ErroRota(404, "Tarefa não encontrada.");
  if (tarefa.concluida && req.query.confirmar !== "true") {
    throw new ErroRota(409, "Esta tarefa já foi feita. Excluir apaga o registro de quando foi feita.", {
      precisaConfirmar: true,
    });
  }
  const { rotaId } = tarefa;
  await tarefa.destroy();
  res.json(await respostaRota(rotaId));
});

// Dar (ou tirar) o check. Qualquer usuário logado pode — é quem está na rua fazendo.
export const marcarTarefa = acao(async (req, res) => {
  const tarefa = await RotaAnoTarefa.findByPk(req.params.id);
  if (!tarefa) throw new ErroRota(404, "Tarefa não encontrada.");
  const { concluida, observacao } = req.body || {};
  if (typeof concluida !== "boolean") throw new ErroRota(400, "Informe se a tarefa foi feita.");
  if (concluida && !tarefa.concluida) {
    tarefa.concluida = true;
    tarefa.concluidaEm = new Date();
    tarefa.concluidaPorId = req.usuario.id;
  } else if (!concluida) {
    tarefa.concluida = false;
    tarefa.concluidaEm = null;
    tarefa.concluidaPorId = null;
  }
  if (observacao !== undefined) {
    const texto = typeof observacao === "string" ? observacao.trim() : "";
    tarefa.observacao = texto || null;
  }
  await tarefa.save();
  res.json(await respostaRota(tarefa.rotaId));
});

// Copia as lojas e o checklist desta rota para outras rotas. Só acrescenta o que
// falta: nada é apagado nem desmarcado nas rotas de destino.
export const copiarRota = acao(async (req, res) => {
  const origem = await RotaAno.findByPk(req.params.id, {
    include: [
      { model: RotaAnoLoja, as: "lojas" },
      { model: RotaAnoTarefa, as: "tarefas" },
    ],
  });
  if (!origem) throw new ErroRota(404, "Rota não encontrada.");
  const destinoIds = [...new Set(Array.isArray(req.body?.destinoIds) ? req.body.destinoIds.map(String) : [])].filter(
    (id) => id !== origem.id,
  );
  if (!destinoIds.length) throw new ErroRota(400, "Escolha ao menos uma rota de destino.");
  if (!origem.lojas.length) throw new ErroRota(400, "Esta rota ainda não tem lojas para copiar.");

  const lojasOrigem = [...origem.lojas].sort((a, b) => a.ordem - b.ordem);
  const resultado = { rotas: 0, lojas: 0, tarefas: 0, jaExistiam: 0, semDataCombinada: 0 };

  await sequelize.transaction(async (transaction) => {
    const destinos = await RotaAno.findAll({ where: { id: destinoIds }, transaction });
    if (destinos.length !== destinoIds.length) throw new ErroRota(400, "Rota de destino não encontrada.");
    const datasPorAno = {};
    for (const destino of destinos) {
      if (!datasPorAno[destino.ano]) {
        const doAno = await RotaAno.findAll({ where: { ano: destino.ano }, attributes: ["data"], transaction });
        datasPorAno[destino.ano] = doAno.map((r) => r.data);
      }
      const janela = janelaDaRota(datasPorAno[destino.ano], destino.data);
      const lojasDestino = await RotaAnoLoja.findAll({ where: { rotaId: destino.id }, transaction });
      const tarefasDestino = await RotaAnoTarefa.findAll({ where: { rotaId: destino.id }, transaction });
      const presentes = new Set(lojasDestino.map((l) => l.lojaId));
      let ordem = lojasDestino.reduce((m, l) => Math.max(m, l.ordem), -1);

      for (const rl of lojasOrigem) {
        if (!presentes.has(rl.lojaId)) {
          await RotaAnoLoja.create({ rotaId: destino.id, lojaId: rl.lojaId, ordem: ++ordem }, { transaction });
          presentes.add(rl.lojaId);
          resultado.lojas += 1;
        }
        for (const t of origem.tarefas.filter((x) => x.lojaId === rl.lojaId)) {
          const existe = tarefasDestino.some(
            (d) =>
              d.lojaId === t.lojaId &&
              d.tipo === t.tipo &&
              (t.tipo !== "OUTRO" || (d.descricao || "").toLowerCase() === (t.descricao || "").toLowerCase()),
          );
          if (existe) {
            resultado.jaExistiam += 1;
            continue;
          }
          const dataPrevista = deslocarDataPrevista(t.dataPrevista, origem.data, janela);
          if (t.dataPrevista && t.dataPrevista !== origem.data && !dataPrevista) resultado.semDataCombinada += 1;
          const nova = await RotaAnoTarefa.create(
            { rotaId: destino.id, lojaId: t.lojaId, tipo: t.tipo, descricao: t.descricao, dataPrevista, ordem: t.ordem },
            { transaction },
          );
          tarefasDestino.push(nova);
          resultado.tarefas += 1;
        }
      }
      resultado.rotas += 1;
    }
  });
  res.json({ ...(await respostaRota(origem.id)), copia: resultado });
});

// --- Alertas para o Painel ---

// Rotas com tarefa para hoje ou atrasada, rotas que são hoje e a próxima rota.
export const alertasRotas = acao(async (req, res) => {
  const hoje = hojeSaoPaulo();
  const rotas = await RotaAno.findAll({
    where: { data: { [Op.lte]: hoje, [Op.gte]: somarDias(hoje, -400) } },
    include: [{ model: RotaAnoTarefa, as: "tarefas", attributes: ["id", "dataPrevista", "concluida", "lojaId"] }],
    order: [["data", "ASC"]],
  });

  const numeroDa = async (rota) => RotaAno.count({ where: { ano: rota.ano, data: { [Op.lte]: rota.data } } });

  const alertas = [];
  for (const rota of rotas) {
    const resumo = resumoRota(rota.data, rota.tarefas, hoje);
    if (resumo.atrasadas === 0 && resumo.paraHoje === 0 && rota.data !== hoje) continue;
    const lojasPendentes = new Set(
      rota.tarefas
        .filter((t) => ["atrasada", "hoje"].includes(situacaoTarefa(t, rota.data, hoje)))
        .map((t) => t.lojaId),
    ).size;
    alertas.push({
      id: rota.id,
      ano: rota.ano,
      data: rota.data,
      numero: await numeroDa(rota),
      ehHoje: rota.data === hoje,
      lojasPendentes,
      ...resumo,
    });
  }

  const proximaRota = await RotaAno.findOne({
    where: { data: { [Op.gt]: hoje } },
    include: [{ model: RotaAnoTarefa, as: "tarefas", attributes: ["id"] }],
    order: [["data", "ASC"]],
  });
  const proxima = proximaRota
    ? {
        id: proximaRota.id,
        ano: proximaRota.ano,
        data: proximaRota.data,
        numero: await numeroDa(proximaRota),
        diasAte: diasEntre(hoje, proximaRota.data),
        tarefas: proximaRota.tarefas.length,
      }
    : null;

  // Mais urgentes primeiro: atrasadas, depois as de hoje.
  alertas.sort((a, b) => (b.atrasadas > 0) - (a.atrasadas > 0) || a.data.localeCompare(b.data));
  res.json({ hoje, alertas, proxima });
});
