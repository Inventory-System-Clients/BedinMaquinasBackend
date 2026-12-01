// Regras puras das "Rotas do ano" (aba Movimentações → Rotas do ano), sem banco,
// para poderem ser testadas isoladamente.
//
// Datas são sempre "AAAA-MM-DD" (DATEONLY, sem hora): comparar como texto já dá a
// ordem certa e não existe o problema de "um dia antes" por causa de fuso.
//
// Conceitos:
// - A numeração (1ª, 2ª, 3ª...) NÃO fica gravada: é a ordem das datas dentro do ano.
//   Assim, mudar ou apagar uma data nunca deixa dois "3ª" nem um buraco.
// - Janela de uma rota = do dia dela até a véspera da rota seguinte. As datas
//   combinadas de cada tarefa ("abastecer dia 10, manutenção dia 15") têm de cair
//   dentro dessa janela.
// - Data efetiva de uma tarefa = a data combinada dela ou, sem data combinada, o dia
//   da rota. É ela que decide se a tarefa está para hoje ou atrasada.

export const TIPOS_TAREFA = ["ABASTECER", "RETIRAR_DINHEIRO", "MANUTENCAO", "OUTRO"];

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function dataValida(texto) {
  if (typeof texto !== "string" || !FORMATO_DATA.test(texto)) return false;
  const data = new Date(`${texto}T12:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === texto;
}

export function somarDias(texto, dias) {
  const data = new Date(`${texto}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export function diasEntre(de, ate) {
  return Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86400000);
}

export function hojeSaoPaulo(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

// Janela da rota de data `data`, dadas todas as datas de rotas do ano.
export function janelaDaRota(datasDoAno, data) {
  const proxima = [...datasDoAno].sort().find((d) => d > data);
  return { inicio: data, fim: proxima ? somarDias(proxima, -1) : null };
}

export function dentroDaJanela(data, janela) {
  return data >= janela.inicio && (!janela.fim || data <= janela.fim);
}

export function dataEfetiva(tarefa, dataRota) {
  return tarefa.dataPrevista || dataRota;
}

// "feita" | "atrasada" | "hoje" | "futura"
export function situacaoTarefa(tarefa, dataRota, hoje) {
  if (tarefa.concluida) return "feita";
  const efetiva = dataEfetiva(tarefa, dataRota);
  if (efetiva < hoje) return "atrasada";
  if (efetiva === hoje) return "hoje";
  return "futura";
}

// Situação da rota inteira, pela situação das tarefas.
// "concluida" | "atrasada" | "hoje" | "andamento" | "planejada" | "sem_tarefas"
export function resumoRota(dataRota, tarefas, hoje) {
  const situacoes = tarefas.map((t) => situacaoTarefa(t, dataRota, hoje));
  const total = tarefas.length;
  const feitas = situacoes.filter((s) => s === "feita").length;
  const atrasadas = situacoes.filter((s) => s === "atrasada").length;
  const paraHoje = situacoes.filter((s) => s === "hoje").length;
  let status;
  if (total === 0) status = "sem_tarefas";
  else if (feitas === total) status = "concluida";
  else if (atrasadas > 0) status = "atrasada";
  else if (paraHoje > 0 || dataRota === hoje) status = "hoje";
  else if (feitas > 0) status = "andamento";
  else status = "planejada";
  return { total, feitas, atrasadas, paraHoje, pendentes: total - feitas, status };
}

// Valida o plano do ano enviado pela tela (quantidade de rotas + datas marcadas).
// Devolve { erro } ou { quantidade, datas } com as datas sem repetição e em ordem.
export function validarPlano({ ano, quantidade, datas }) {
  const anoNum = Number(ano);
  if (!Number.isInteger(anoNum) || anoNum < 2000 || anoNum > 2100) return { erro: "Ano inválido." };
  const qtd = Number(quantidade);
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > 366) {
    return { erro: "A quantidade de rotas no ano deve ser um número inteiro de 1 a 366." };
  }
  if (!Array.isArray(datas)) return { erro: "Envie a lista de datas das rotas." };
  const invalidas = datas.filter((d) => !dataValida(d));
  if (invalidas.length) return { erro: `Data inválida: ${invalidas[0]}.` };
  const foraDoAno = datas.filter((d) => !d.startsWith(`${anoNum}-`));
  if (foraDoAno.length) return { erro: `A data ${foraDoAno[0]} não é de ${anoNum}.` };
  const unicas = [...new Set(datas)].sort();
  if (unicas.length !== datas.length) return { erro: "Há datas repetidas: cada dia só pode ter uma rota." };
  if (unicas.length > qtd) {
    return { erro: `Foram marcadas ${unicas.length} datas, mas o plano é de ${qtd} rota(s). Aumente a quantidade ou desmarque datas.` };
  }
  return { quantidade: qtd, datas: unicas };
}

// Ao copiar uma tarefa para outra rota, a data combinada mantém a mesma distância do
// dia da rota (ex.: "4 dias depois da rota"). Se cair fora da janela da rota de
// destino, fica sem data combinada (= no dia da rota).
export function deslocarDataPrevista(dataPrevista, dataRotaOrigem, janelaDestino) {
  if (!dataPrevista) return null;
  const nova = somarDias(janelaDestino.inicio, diasEntre(dataRotaOrigem, dataPrevista));
  if (nova === janelaDestino.inicio) return null;
  return dentroDaJanela(nova, janelaDestino) ? nova : null;
}
