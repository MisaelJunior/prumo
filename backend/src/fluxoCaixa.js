// US10: fluxo de caixa por mês
// Entradas = parcelas dos projetos. Saídas = despesas (de projeto e fixas).
// Tudo é atribuído ao mês do vencimento da parcela ou da data da despesa, porque
// o banco não guarda o dia em que o pagamento foi feito.
//   previsto  = valor total dos lançamentos do mês
//   realizado = parte que já foi recebida (valor_pago) ou paga (despesa marcada como paga)

const paraCent = (valor) => Math.round(Number(valor) * 100);
const emReais = (centavos) => centavos / 100;

// mês no formato AAAA-MM (o ano 0000 não existe no banco)
export function mesValido(mes) {
  return typeof mes === 'string' && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

// parcelas: { valor, valor_pago, vencimento }
// despesas: { valor, paga, data }
// as datas chegam como 'AAAA-MM-DD'
export function calcularFluxoMensal(mes, todasParcelas, todasDespesas) {
  const doMes = (iso) => iso.startsWith(`${mes}-`);
  const parcelas = todasParcelas.filter((p) => doMes(p.vencimento));
  const despesas = todasDespesas.filter((d) => doMes(d.data));
  const somar = (lista, valorDe) => lista.reduce((soma, item) => soma + valorDe(item), 0);

  const entradasPrevisto = somar(parcelas, (p) => paraCent(p.valor));
  const entradasRealizado = somar(parcelas, (p) => paraCent(p.valor_pago));
  const saidasPrevisto = somar(despesas, (d) => paraCent(d.valor));
  const saidasRealizado = somar(despesas.filter((d) => d.paga), (d) => paraCent(d.valor));

  return {
    mes,
    entradas: { previsto: emReais(entradasPrevisto), realizado: emReais(entradasRealizado) },
    saidas: { previsto: emReais(saidasPrevisto), realizado: emReais(saidasRealizado) },
    saldo: {
      previsto: emReais(entradasPrevisto - saidasPrevisto),
      realizado: emReais(entradasRealizado - saidasRealizado),
    },
  };
}
