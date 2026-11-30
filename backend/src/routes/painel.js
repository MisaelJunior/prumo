import { Router } from 'express';
import { pool } from '../db.js';
import { calcularPainel } from '../painel.js';
import { hojeISO } from '../parcelas.js';

const router = Router();

// GET /api/painel - total a receber, total a pagar e saldo previsto
router.get('/', async (req, res) => {
  try {
    const parcelas = await pool.query(
      `SELECT valor, valor_pago, to_char(vencimento, 'YYYY-MM-DD') AS vencimento
       FROM parcelas`
    );
    const despesas = await pool.query(
      `SELECT valor, paga, to_char(data, 'YYYY-MM-DD') AS data
       FROM despesas`
    );

    res.json(calcularPainel(parcelas.rows, despesas.rows, hojeISO()));
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar o painel' });
  }
});

export default router;