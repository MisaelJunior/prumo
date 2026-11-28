
import { describe, it, expect } from 'vitest';
import { resumirParcelas, calcularPainel } from '../painel.js';

const hoje = '2026-11-24';

const parcela = (extra) => ({
  valor: '1000.00',
  valor_pago: '0.00',
  vencimento: '2026-12-10',
  ...extra,
});

const despesa = (extra) => ({
  valor: '500.00',
  paga: false,
  data: '2026-12-10',
  ...extra,
});

describe('resumirParcelas', () => {
  it('total a receber é a soma das parcelas em aberto', () => {
    const lista = [parcela({ valor: '1000.00' }), parcela({ valor: '250.50' })];
    const r = resumirParcelas(lista, hoje);

    expect(r.total_em_aberto).toBe(1250.5);
    expect(r.quantidade_em_aberto).toBe(2);
  });

  it('baixa parcial reduz o saldo em aberto da parcela', () => {
    const r = resumirParcelas([parcela({ valor: '1000.00', valor_pago: '400.00' })], hoje);

    expect(r.total_em_aberto).toBe(600);
    expect(r.quantidade_em_aberto).toBe(1);
  });

  it('parcela totalmente paga não entra no total', () => {
    const r = resumirParcelas([parcela({ valor_pago: '1000.00' })], hoje);

    expect(r.total_em_aberto).toBe(0);
    expect(r.quantidade_em_aberto).toBe(0);
  });

  it('conta as atrasadas: venceu antes de hoje e ainda tem saldo', () => {
    const lista = [
      parcela({ valor: '800.00', valor_pago: '300.00', vencimento: '2026-11-20' }),
      parcela({ valor: '200.00', vencimento: '2026-11-01' }),
      parcela({ valor: '1000.00', vencimento: '2026-12-10' }),
    ];

    expect(resumirParcelas(lista, hoje).atrasadas).toEqual({ quantidade: 2, total: 700 });
  });

  it('a que vence hoje não conta como atrasada', () => {
    const r = resumirParcelas([parcela({ vencimento: hoje })], hoje);

    expect(r.atrasadas).toEqual({ quantidade: 0, total: 0 });
    expect(r.quantidade_em_aberto).toBe(1);
  });

  it('parcela paga e vencida não conta como atrasada', () => {
    const r = resumirParcelas([parcela({ valor_pago: '1000.00', vencimento: '2026-11-01' })], hoje);

    expect(r.atrasadas).toEqual({ quantidade: 0, total: 0 });
  });

  it('sem parcelas, tudo zerado', () => {
    expect(resumirParcelas([], hoje)).toEqual({
      total_em_aberto: 0,
      quantidade_em_aberto: 0,
      atrasadas: { quantidade: 0, total: 0 },
    });
  });

  it('soma centavos sem erro de arredondamento', () => {
    const lista = [parcela({ valor: '0.10' }), parcela({ valor: '0.20' })];

    expect(resumirParcelas(lista, hoje).total_em_aberto).toBe(0.3);
  });
});

describe('calcularPainel', () => {
  it('saldo previsto é o total a receber menos o total a pagar', () => {
    const r = calcularPainel([parcela({ valor: '3000.00' })], [despesa({ valor: '1200.00' })], hoje);

    expect(r.a_receber.total_em_aberto).toBe(3000);
    expect(r.a_pagar.total_em_aberto).toBe(1200);
    expect(r.saldo_previsto).toBe(1800);
  });
    it('saldo previsto fica negativo quando há mais a pagar do que a receber', () => {
    const r = calcularPainel([parcela({ valor: '500.00' })], [despesa({ valor: '800.00' })], hoje);

    expect(r.saldo_previsto).toBe(-300);
  });
    it('despesas pagas não entram no total a pagar', () => {
    const lista = [despesa({ valor: '500.00' }), despesa({ valor: '900.00', paga: true })];
    const r = calcularPainel([], lista, hoje);

    expect(r.a_pagar.total_em_aberto).toBe(500);
    expect(r.a_pagar.quantidade_em_aberto).toBe(1);
  });
    it('mostra a quantidade de itens atrasados de cada lado', () => {
    const parcelas = [parcela({ vencimento: '2026-11-10' }), parcela({ vencimento: '2026-11-15' })];
    const despesas = [despesa({ valor: '300.00', data: '2026-11-05' }), despesa({ data: '2026-12-01' })];
    const r = calcularPainel(parcelas, despesas, hoje);

    expect(r.a_receber.atrasadas).toEqual({ quantidade: 2, total: 2000 });
    expect(r.a_pagar.atrasadas).toEqual({ quantidade: 1, total: 300 });
  });
    it('atualiza depois de uma baixa de parcela e de uma baixa de despesa', () => {
    const antes = calcularPainel([parcela({ valor: '1000.00' })], [despesa({ valor: '400.00' })], hoje);
    const depois = calcularPainel(
      [parcela({ valor: '1000.00', valor_pago: '300.00' })],
      [despesa({ valor: '400.00', paga: true })],
      hoje
    );

    expect(antes.saldo_previsto).toBe(600);
    expect(depois.a_receber.total_em_aberto).toBe(700);
    expect(depois.a_pagar.total_em_aberto).toBe(0);
    expect(depois.saldo_previsto).toBe(700);
  });
    it('saldo previsto soma centavos sem erro de arredondamento', () => {
    const r = calcularPainel([parcela({ valor: '0.30' })], [despesa({ valor: '0.10' })], hoje);

    expect(r.saldo_previsto).toBe(0.2);
  });
    it('sem nada lançado, tudo zerado', () => {
    expect(calcularPainel([], [], hoje)).toEqual({
      a_receber: { total_em_aberto: 0, quantidade_em_aberto: 0, atrasadas: { quantidade: 0, total: 0 } },
      a_pagar: { total_em_aberto: 0, quantidade_em_aberto: 0, atrasadas: { quantidade: 0, total: 0 } },
      saldo_previsto: 0,
    });
  });
});