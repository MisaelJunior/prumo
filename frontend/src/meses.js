// US10: ajuda para navegar entre os meses, que são sempre texto no formato AAAA-MM
const nomesMeses = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

// '2026-11' -> 'Novembro de 2026'
export function formatarMesAno(anoMes) {
  const [ano, mes] = anoMes.split('-').map(Number);
  return `${nomesMeses[mes - 1]} de ${ano}`;
}

// anda alguns meses para frente (positivo) ou para trás (negativo)
// somarMeses('2026-12', 1) -> '2027-01'
export function somarMeses(anoMes, quantidade) {
  const [ano, mes] = anoMes.split('-').map(Number);
  const total = ano * 12 + (mes - 1) + quantidade;
  const novoAno = Math.floor(total / 12);
  const novoMes = (total % 12) + 1;
  return `${String(novoAno).padStart(4, '0')}-${String(novoMes).padStart(2, '0')}`;
}
