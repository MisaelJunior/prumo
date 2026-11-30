// US10: fluxo de caixa por mês
// Entradas = parcelas dos projetos. Saídas = despesas (de projeto e fixas).
// Tudo é atribuído ao mês do vencimento da parcela ou da data da despesa, porque
// o banco não guarda o dia em que o pagamento foi feito.
//   previsto  = valor total dos lançamentos do mês
//   realizado = parte que já foi recebida (valor_pago) ou paga (despesa marcada como paga)

// mês no formato AAAA-MM (o ano 0000 não existe no banco)
export function mesValido(mes) {
  return typeof mes === 'string' && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}
