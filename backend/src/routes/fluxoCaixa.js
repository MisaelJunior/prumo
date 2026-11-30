import { Router } from 'express';
import { pool } from '../db.js';
import { calcularFluxoMensal, mesValido } from '../fluxoCaixa.js';
import { hojeISO } from '../parcelas.js';

const router = Router();

// GET /api/fluxo-caixa?mes=AAAA-MM - entradas e saídas do mês, previstas e realizadas (US10)
router.get('/', async (req, res) => {
  const { mes } = req.query;
  if (!mesValido(mes)) {
    return res.status(400).json({ erros: { mes: 'Informe o mês no formato AAAA-MM' } });
  }

  try {
    const inicio = `${mes}-01`;

    const [parcelas, despesas] = await Promise.all([
      pool.query(
        `SELECT pa.id, pa.descricao, pa.valor, pa.valor_pago,
                to_char(pa.vencimento, 'YYYY-MM-DD') AS vencimento,
                p.descricao AS projeto, c.nome AS cliente
         FROM parcelas pa
         JOIN projetos p ON pa.projeto_id = p.id
         JOIN clientes c ON p.cliente_id = c.id
         WHERE pa.vencimento >= $1::date AND pa.vencimento < ($1::date + INTERVAL '1 month')
         ORDER BY pa.vencimento, pa.id`,
        [inicio]
      ),
      pool.query(
        `SELECT d.id, d.categoria, d.descricao, d.valor, d.paga,
                to_char(d.data, 'YYYY-MM-DD') AS data,
                p.descricao AS projeto
         FROM despesas d
         LEFT JOIN projetos p ON d.projeto_id = p.id
         WHERE d.data >= $1::date AND d.data < ($1::date + INTERVAL '1 month')
         ORDER BY d.data, d.id`,
        [inicio]
      ),
    ]);

    res.json(calcularFluxoMensal(mes, parcelas.rows, despesas.rows, hojeISO()));
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao calcular o fluxo de caixa' });
  }
});

export default router;
