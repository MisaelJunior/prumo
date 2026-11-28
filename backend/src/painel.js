// US09: totais do painel
export function resumirParcelas(parcelas, hoje) {
  const total = parcelas.reduce((soma, p) => soma + Number(p.valor) - Number(p.valor_pago), 0);
  return {
    total_em_aberto: total,
    quantidade_em_aberto: parcelas.length,
  };
}