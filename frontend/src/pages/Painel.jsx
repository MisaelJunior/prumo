import { useEffect, useState } from "react";
import { api } from "../api.js";
import { moeda } from "../format.js";
import FluxoCaixa from "./FluxoCaixa.jsx";

// US09: painel com total a receber, total a pagar e saldo previsto
const plural = (n, singular, varios) => `${n} ${n === 1 ? singular : varios}`;

function Atrasados({ resumo, singular, varios }) {
  const { quantidade, total } = resumo.atrasadas;
  if (quantidade === 0) return <span>{plural(0, singular, varios)}</span>;

  return (
    <span style={{ color: "var(--erro)" }}>
      {plural(quantidade, singular, varios)} · {moeda(total)}
    </span>
  );
}

export default function Painel() {
  const [painel, setPainel] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    api("/api/painel")
      .then(setPainel)
      .catch(() => setErro("Não foi possível carregar o painel."));
  }, []);

  return (
    <>
      <div className="cabecalho">
        <div>
          <h2>Painel</h2>
          <p className="sub">O que entra, o que sai e o que deve sobrar.</p>
        </div>
      </div>

      {erro && <p className="erro-texto">{erro}</p>}
      {!painel && !erro && <p className="sub">Carregando...</p>}

      {painel && (
        <div className="cards tres">
          <div className="cartao-numero">
            <small>Total a receber</small>
            <strong>{moeda(painel.a_receber.total_em_aberto)}</strong>
            <span>
              {plural(painel.a_receber.quantidade_em_aberto, "parcela em aberto", "parcelas em aberto")}
            </span>
            <Atrasados resumo={painel.a_receber} singular="parcela atrasada" varios="parcelas atrasadas" />
          </div>

          <div className="cartao-numero">
            <small>Total a pagar</small>
            <strong>{moeda(painel.a_pagar.total_em_aberto)}</strong>
            <span>
              {plural(painel.a_pagar.quantidade_em_aberto, "despesa em aberto", "despesas em aberto")}
            </span>
            <Atrasados resumo={painel.a_pagar} singular="despesa atrasada" varios="despesas atrasadas" />
          </div>

          <div className="cartao-numero">
            <small>Saldo previsto</small>
            <strong>{moeda(painel.saldo_previsto)}</strong>
            <span>Total a receber menos total a pagar</span>
          </div>
        </div>
      )}
      <FluxoCaixa/>
    </>
  );
}
