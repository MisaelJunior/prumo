import { describe, it, expect } from 'vitest';
import { mesValido, calcularFluxoMensal } from '../fluxoCaixa.js';

const hoje = '2026-11-18';

// as linhas chegam do banco com o valor em texto, como '350.90'
const parcela = (extra) => ({
    id: 1,
    descricao: 'Parcela 1 de 3',
    valor: '1000.00',
    valor_pago: '0.00',
    vencimento: '2026-11-10',
    projeto: 'Armário de cozinha',
    cliente: 'Maria',
    ...extra,
});

const despesa = (extra) => ({
    id: 1,
    descricao: 'Aluguel',
    valor: '500.00',
    data: '2026-11-05',
    paga: false,
    categoria: null,
    projeto: null,
    ...extra,
});

describe('mesValido', () => {
    it('aceita um mês no formato AAAA-MM', () => {
        expect(mesValido('2026-11')).toBe(true);
        expect(mesValido('2026-01')).toBe(true);
        expect(mesValido('2026-12')).toBe(true);
    });
    it('recusa mês fora de 01 a 12', () => {
        expect(mesValido('2026-00')).toBe(false);
        expect(mesValido('2026-13')).toBe(false);
    });
    it('recusa formatos diferentes de AAAA-MM', () => {
        expect(mesValido('2026-1')).toBe(false);
        expect(mesValido('26-11')).toBe(false);
        expect(mesValido('2026-11-01')).toBe(false);
        expect(mesValido('novembro')).toBe(false);
        expect(mesValido('')).toBe(false);
    });
    it('recusa o ano 0000, que o banco não aceita', () => {
        expect(mesValido('0000-05')).toBe(false);
    });
    it('recusa o que não é texto', () => {
        expect(mesValido(undefined)).toBe(false);
        expect(mesValido(null)).toBe(false);
        expect(mesValido(202611)).toBe(false);
        expect(mesValido(['2026-11'])).toBe(false);
    });
});

describe('calcularFluxoMensal', () => {
    it('soma as entradas previstas e realizadas do mês', () => {
        const parcelas = [
            parcela({ id: 1, valor: '1000.00', valor_pago: '400.00' }),
            parcela({ id: 2, valor: '500.00', valor_pago: '500.00' }),
        ];
        const r = calcularFluxoMensal('2026-11', parcelas, [], hoje);

        expect(r.entradas).toEqual({ previsto: 1500, realizado: 900 });
    });
    it('soma as saídas previstas e só conta como realizada a despesa paga', () => {
        const despesas = [
            despesa({ id: 1, valor: '800.00', paga: true }),
            despesa({ id: 2, valor: '200.00', paga: false }),
        ];
        const r = calcularFluxoMensal('2026-11', [], despesas, hoje);

        expect(r.saidas).toEqual({ previsto: 1000, realizado: 800 });
    });
    it('conta despesas de projeto e despesas fixas juntas', () => {
        const despesas = [
            despesa({ id: 1, valor: '300.00', categoria: 'material', projeto: 'Armário de cozinha' }),
            despesa({ id: 2, valor: '700.00' }),
        ];
        const r = calcularFluxoMensal('2026-11', [], despesas, hoje);

        expect(r.saidas.previsto).toBe(1000);
    });
    it('o saldo é entradas menos saídas, previsto e realizado', () => {
        const parcelas = [
            parcela({ id: 1, valor: '1000.00', valor_pago: '400.00' }),
            parcela({ id: 2, valor: '500.00', valor_pago: '500.00' }),
        ];
        const despesas = [
            despesa({ id: 1, valor: '800.00', paga: true }),
            despesa({ id: 2, valor: '200.00', paga: false }),
        ];
        const r = calcularFluxoMensal('2026-11', parcelas, despesas, hoje);

        expect(r.saldo).toEqual({ previsto: 500, realizado: 100 });
    });
    it('saldo fica negativo quando as saídas passam das entradas', () => {
        const r = calcularFluxoMensal(
            '2026-11',
            [parcela({ valor: '1000.00' })],
            [despesa({ valor: '1200.00' })],
            hoje
        );

        expect(r.saldo.previsto).toBe(-200);
    });
    it('o mês de dezembro não puxa os lançamentos de janeiro', () => {
        const parcelas = [
            parcela({ id: 1, valor: '100.00', vencimento: '2026-12-31' }),
            parcela({ id: 2, valor: '900.00', vencimento: '2027-01-01' }),
        ];
        const r = calcularFluxoMensal('2026-12', parcelas, [], hoje);

        expect(r.entradas.previsto).toBe(100);
    });
    it('não erra a conta com centavos', () => {
        const r = calcularFluxoMensal(
            '2026-11',
            [parcela({ id: 1, valor: '0.10' }), parcela({ id: 2, valor: '0.20' })],
            [despesa({ valor: '0.10' })],
            hoje
        );

        expect(r.entradas.previsto).toBe(0.3);
        expect(r.saldo.previsto).toBe(0.2);
    });
});
