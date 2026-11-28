import { useEffect, useState } from "react";
import { api } from "../api.js";
import { moeda } from "../format.js";

// US09: painel com total a receber, total a pagar e saldo previsto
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
            <span>{painel.a_receber.quantidade_em_aberto} parcelas em aberto</span>
          </div>

          <div className="cartao-numero">
            <small>Total a pagar</small>
            <strong>{moeda(painel.a_pagar.total_em_aberto)}</strong>
            <span>{painel.a_pagar.quantidade_em_aberto} despesas em aberto</span>
          </div>

          <div className="cartao-numero">
            <small>Saldo previsto</small>
            <strong>{moeda(painel.saldo_previsto)}</strong>
            <span>Total a receber menos total a pagar</span>
          </div>
        </div>
      )}
    </>
  );
}