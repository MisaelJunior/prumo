// US09: totais do painel. Tudo é somado em centavos para não errar a conta.
const centavos = (valor) => Math.round(Number(valor) * 100);

export function resumirParcelas(parcelas, hoje) {
  const abertas = parcelas.filter((p) => centavos(p.valor_pago) < centavos(p.valor));
  const atrasadas = abertas.filter((p) => p.vencimento < hoje);
  const somar = (lista) => lista.reduce((soma, p) => soma + centavos(p.valor) - centavos(p.valor_pago), 0) / 100;

  return {
    total_em_aberto: somar(abertas),
    quantidade_em_aberto: abertas.length,
    atrasadas: { quantidade: atrasadas.length, total: somar(atrasadas) },
  };
}