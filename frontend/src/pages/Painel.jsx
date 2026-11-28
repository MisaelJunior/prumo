import { useEffect, useState } from "react";
import { api } from "../api.js";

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
    </>
  );
}