import request from 'supertest';
import { describe, it, expect, beforeAll } from 'vitest';
import app from '../app.js';
import { gerarToken } from '../auth.js';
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

const zerado = {
    mes: '2026-11',
    entradas: { previsto: 0, realizado: 0 },
    saidas: { previsto: 0, realizado: 0 },
    saldo: { previsto: 0, realizado: 0 },
    lancamentos: [],
};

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
    it('só conta o que vence no mês escolhido', () => {
        const parcelas = [
            parcela({ id: 1, valor: '100.00', vencimento: '2026-10-31' }),
            parcela({ id: 2, valor: '200.00', vencimento: '2026-11-01' }),
            parcela({ id: 3, valor: '300.00', vencimento: '2026-11-30' }),
            parcela({ id: 4, valor: '400.00', vencimento: '2026-12-01' }),
        ];
        const despesas = [
            despesa({ id: 1, valor: '10.00', data: '2026-10-31' }),
            despesa({ id: 2, valor: '20.00', data: '2026-11-01' }),
            despesa({ id: 3, valor: '30.00', data: '2026-11-30' }),
            despesa({ id: 4, valor: '40.00', data: '2026-12-01' }),
        ];
        const r = calcularFluxoMensal('2026-11', parcelas, despesas, hoje);

        expect(r.entradas.previsto).toBe(500);
        expect(r.saidas.previsto).toBe(50);
        expect(r.lancamentos.map((l) => `${l.tipo}${l.id}`).sort()).toEqual([
            'entrada2', 'entrada3', 'saida2', 'saida3',
        ]);
    });
    it('o mês de dezembro não puxa os lançamentos de janeiro', () => {
        const parcelas = [
            parcela({ id: 1, valor: '100.00', vencimento: '2026-12-31' }),
            parcela({ id: 2, valor: '900.00', vencimento: '2027-01-01' }),
        ];
        const r = calcularFluxoMensal('2026-12', parcelas, [], hoje);

        expect(r.entradas.previsto).toBe(100);
    });
    it('mês sem lançamentos mostra tudo zerado', () => {
        expect(calcularFluxoMensal('2026-11', [], [], hoje)).toEqual(zerado);
    });
    it('mês sem lançamentos continua zerado mesmo com lançamentos em outros meses', () => {
        const r = calcularFluxoMensal(
            '2026-11',
            [parcela({ vencimento: '2026-10-10' })],
            [despesa({ data: '2026-12-05' })],
            hoje
        );

        expect(r).toEqual(zerado);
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
    it('os totais batem com os lançamentos listados do mês', () => {
        const parcelas = [
            parcela({ id: 1, valor: '1000.10', valor_pago: '400.05' }),
            parcela({ id: 2, valor: '500.20', valor_pago: '500.20' }),
            parcela({ id: 3, valor: '0.30', valor_pago: '0.00', vencimento: '2026-11-25' }),
        ];
        const despesas = [
            despesa({ id: 1, valor: '800.10', paga: true }),
            despesa({ id: 2, valor: '200.20', paga: false, data: '2026-11-20' }),
        ];
        const r = calcularFluxoMensal('2026-11', parcelas, despesas, hoje);

        const somar = (tipo, campo) =>
            r.lancamentos
                .filter((l) => l.tipo === tipo)
                .reduce((soma, l) => soma + Math.round(l[campo] * 100), 0) / 100;

        expect(r.entradas.previsto).toBe(somar('entrada', 'valor'));
        expect(r.entradas.realizado).toBe(somar('entrada', 'realizado'));
        expect(r.saidas.previsto).toBe(somar('saida', 'valor'));
        expect(r.saidas.realizado).toBe(somar('saida', 'realizado'));
    });
    it('lista os lançamentos por data, com a entrada antes da saída no mesmo dia', () => {
        const parcelas = [
            parcela({ id: 7, vencimento: '2026-11-20' }),
            parcela({ id: 8, vencimento: '2026-11-05' }),
        ];
        const despesas = [
            despesa({ id: 3, data: '2026-11-20' }),
            despesa({ id: 4, data: '2026-11-01' }),
        ];
        const r = calcularFluxoMensal('2026-11', parcelas, despesas, hoje);

        expect(r.lancamentos.map((l) => `${l.data} ${l.tipo}${l.id}`)).toEqual([
            '2026-11-01 saida4',
            '2026-11-05 entrada8',
            '2026-11-20 entrada7',
            '2026-11-20 saida3',
        ]);
    });
    it('cada lançamento traz a situação e o valor realizado', () => {
        const parcelas = [
            parcela({ id: 1, vencimento: '2026-11-10', valor: '1000.00', valor_pago: '0.00' }),
            parcela({ id: 2, vencimento: '2026-11-25', valor: '1000.00', valor_pago: '400.00' }),
            parcela({ id: 3, vencimento: '2026-11-12', valor: '1000.00', valor_pago: '1000.00' }),
        ];
        const despesas = [
            despesa({ id: 1, data: '2026-11-05', paga: true }),
            despesa({ id: 2, data: '2026-11-30', paga: false }),
        ];
        const r = calcularFluxoMensal('2026-11', parcelas, despesas, hoje);
        const por = (tipo, id) => r.lancamentos.find((l) => l.tipo === tipo && l.id === id);

        expect(por('entrada', 1)).toMatchObject({ situacao: 'atrasada', valor: 1000, realizado: 0 });
        expect(por('entrada', 2)).toMatchObject({ situacao: 'parcial', valor: 1000, realizado: 400 });
        expect(por('entrada', 3)).toMatchObject({ situacao: 'paga', valor: 1000, realizado: 1000 });
        expect(por('saida', 1)).toMatchObject({ situacao: 'paga', valor: 500, realizado: 500 });
        expect(por('saida', 2)).toMatchObject({ situacao: 'em aberto', valor: 500, realizado: 0 });
    });
    it('a entrada traz projeto e cliente, e a saída fixa vem sem projeto', () => {
        const r = calcularFluxoMensal('2026-11', [parcela()], [despesa()], hoje);
        const entrada = r.lancamentos.find((l) => l.tipo === 'entrada');
        const saida = r.lancamentos.find((l) => l.tipo === 'saida');

        expect(entrada).toMatchObject({ projeto: 'Armário de cozinha', cliente: 'Maria', descricao: 'Parcela 1 de 3' });
        expect(saida).toMatchObject({ projeto: null, categoria: null, descricao: 'Aluguel' });
    });
    it('devolve o mês consultado', () => {
        expect(calcularFluxoMensal('2026-12', [], [], hoje).mes).toBe('2026-12');
    });
});

describe('GET /api/fluxo-caixa', () => {
    let token;

    beforeAll(() => {
        process.env.JWT_SECRET = 'segredo-teste';
        token = gerarToken({ id: 1, usuario: 'admin' });
    });

    const consultar = (consulta) =>
        request(app).get(`/api/fluxo-caixa${consulta}`).set('Authorization', `Bearer ${token}`);

    it('sem token devolve 401', async () => {
        const r = await request(app).get('/api/fluxo-caixa?mes=2026-11');
        expect(r.status).toBe(401);
    });
    it('recusa quando o mês não é informado', async () => {
        const r = await consultar('');
        expect(r.status).toBe(400);
        expect(r.body.erros).toHaveProperty('mes');
    });
    it('recusa mês inválido', async () => {
        const r = await consultar('?mes=2026-13');
        expect(r.status).toBe(400);
        expect(r.body.erros).toHaveProperty('mes');
    });
    it('recusa o mês repetido na URL', async () => {
        const r = await consultar('?mes=2026-11&mes=2026-12');
        expect(r.status).toBe(400);
        expect(r.body.erros).toHaveProperty('mes');
    });
});
