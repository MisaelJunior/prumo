import { describe, it, expect } from 'vitest';
import { mesValido } from '../fluxoCaixa.js';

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
