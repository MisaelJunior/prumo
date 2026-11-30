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
