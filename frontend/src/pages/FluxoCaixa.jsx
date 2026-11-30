import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { moeda } from '../format.js';
import { hojeISO } from '../despesas.js';
import { formatarMesAno, somarMeses } from '../meses.js';

const mesDeHoje = () => hojeISO().slice(0, 7);

export default function FluxoCaixa() {
  const [mesAtual] = useState(mesDeHoje);
  const [mes, setMes] = useState(mesAtual);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let cancelado = false;
    api(`/api/fluxo-caixa?mes=${mes}`)
      .then((dados) => { if (!cancelado) setResultado({ mes, dados }); })
      .catch(() => {
        if (!cancelado) setResultado({ mes, erro: 'Não foi possível carregar o fluxo de caixa.' });
      });
    return () => { cancelado = true; };
  }, [mes]);

  // só vale a resposta do mês que está na tela; ao trocar de mês, volta a "Carregando"
  const atual = resultado?.mes === mes ? resultado : null;
  const dados = atual?.dados;

  return (
    <>
      <div className="cabecalho">
        <div>
          <h2>Fluxo de caixa</h2>
          <p className="sub">Entradas e saídas do mês, previstas e realizadas.</p>
        </div>
        <div className="navegador-mes">
          <button
            className="botao-claro botao-pequeno"
            aria-label="Mês anterior"
            onClick={() => setMes(somarMeses(mes, -1))}
          >
            ←
          </button>
          <strong className="mes-titulo">{formatarMesAno(mes)}</strong>
          <button
            className="botao-claro botao-pequeno"
            aria-label="Próximo mês"
            onClick={() => setMes(somarMeses(mes, 1))}
          >
            →
          </button>
          <button
            className="botao-claro botao-pequeno"
            disabled={mes === mesAtual}
            onClick={() => setMes(mesAtual)}
          >
            Mês atual
          </button>
        </div>
      </div>

      {atual?.erro && <p className="erro-texto">{atual.erro}</p>}
      {!atual && <p className="sub">Carregando…</p>}

      {dados && (
        <>
          <div className="cards tres">
            <div className="cartao-numero">
              <small>Entradas previstas</small>
              <strong>{moeda(dados.entradas.previsto)}</strong>
              <span>Realizado: {moeda(dados.entradas.realizado)}</span>
            </div>
            <div className="cartao-numero">
              <small>Saídas previstas</small>
              <strong>{moeda(dados.saidas.previsto)}</strong>
              <span>Realizado: {moeda(dados.saidas.realizado)}</span>
            </div>
            <div className="cartao-numero">
              <small>Saldo previsto</small>
              <strong>{moeda(dados.saldo.previsto)}</strong>
              <span>Realizado: {moeda(dados.saldo.realizado)}</span>
            </div>
          </div>
        </>
      )}
    </>
  );
}
