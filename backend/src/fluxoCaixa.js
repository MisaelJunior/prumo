// US10: fluxo de caixa por mês
// Entradas = parcelas dos projetos. Saídas = despesas (de projeto e fixas).
// Tudo é atribuído ao mês do vencimento da parcela ou da data da despesa, porque
// o banco não guarda o dia em que o pagamento foi feito.
//   previsto  = valor total dos lançamentos do mês
//   realizado = parte que já foi recebida (valor_pago) ou paga (despesa marcada como paga)

const paraCent = (valor) => Math.round(Number(valor) * 100);
const somar = (lista, campo) => lista.reduce((soma, l) => soma + l[campo], 0);
const emReais = (centavos) => centavos / 100;

// mês no formato AAAA-MM (o ano 0000 não existe no banco)
export function mesValido(mes) {
  return typeof mes === 'string' && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

// parcelas: { id, valor, valor_pago, vencimento }
// despesas: { id, valor, paga, data }
// as datas chegam como 'AAAA-MM-DD'
export function calcularFluxoMensal(mes, parcelas, despesas) {
  const doMes = (iso) => iso.startsWith(`${mes}-`);

  const entradas = parcelas
    .filter((p) => doMes(p.vencimento))
    .map((p) => ({
      tipo: 'entrada',
      id: p.id,
      data: p.vencimento,
      valor: paraCent(p.valor),
      realizado: paraCent(p.valor_pago),
    }));

  const saidas = despesas
    .filter((d) => doMes(d.data))
    .map((d) => ({
      tipo: 'saida',
      id: d.id,
      data: d.data,
      valor: paraCent(d.valor),
      realizado: d.paga ? paraCent(d.valor) : 0,
    }));

  const entradasPrevisto = somar(entradas, 'valor');
  const entradasRealizado = somar(entradas, 'realizado');
  const saidasPrevisto = somar(saidas, 'valor');
  const saidasRealizado = somar(saidas, 'realizado');

  return {
    mes,
    entradas: { previsto: emReais(entradasPrevisto), realizado: emReais(entradasRealizado) },
    saidas: { previsto: emReais(saidasPrevisto), realizado: emReais(saidasRealizado) },
    saldo: {
      previsto: emReais(entradasPrevisto - saidasPrevisto),
      realizado: emReais(entradasRealizado - saidasRealizado),
    },
    lancamentos: [...entradas, ...saidas]
      .map((l) => ({ ...l, valor: emReais(l.valor), realizado: emReais(l.realizado) })),
  };
}
