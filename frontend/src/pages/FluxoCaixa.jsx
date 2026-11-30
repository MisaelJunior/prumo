import { useEffect, useState } from "react";
import { api } from "../api.js";
import { moeda, dataBR } from "../format.js";
import { hojeISO, nomeCategoria } from "../despesas.js";
import { formatarMesAno, somarMeses } from "../meses.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const exportarRelatorio = (mes, dados) => {
  try {

    if (!dados) {
      throw new Error("Os dados financeiros não foram encontrados.");
    }

    const doc = new jsPDF();

    console.log("Iniciando exportação...");
    console.log("Mês selecionado:", mes);
    console.log("Dados:", dados);

    if (!dados) {
      console.error("Dados não encontrados!");
      return;
    }

    console.log("Documento PDF criado!");

    const mesFormatado = formatarMes(mes);

    // Cabeçalho
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Relatório de Fluxo de Caixa", 14, 20);

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`Período: ${mesFormatado}`, 14, 28);

    doc.setFontSize(9);
    doc.text(`Gerado em: ${new Date().toLocaleDateString("pt-BR")}`, 14, 34);

    // Resumo financeiro
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("Resumo financeiro", 14, 46);

    autoTable(doc, {
      startY: 51,
      head: [["Indicador", "Previsto", "Realizado"]],
      body: [
        [
          "Entradas",
          moeda(dados.entradas.previsto),
          moeda(dados.entradas.realizado),
        ],
        ["Saídas", moeda(dados.saidas.previsto), moeda(dados.saidas.realizado)],
        ["Saldo", moeda(dados.saldo.previsto), moeda(dados.saldo.realizado)],
      ],
      theme: "grid",
      headStyles: {
        fillColor: [39, 67, 96],
      },
      styles: {
        fontSize: 10,
        cellPadding: 4,
      },
    });

    // Lançamentos
    const posicao = doc.lastAutoTable.finalY + 15;

    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("Lançamentos do mês", 14, posicao);

    autoTable(doc, {
      startY: posicao + 5,
      head: [
        [
          "Lançamento",
          "Projeto / Detalhes",
          "Tipo",
          "Data",
          "Previsto",
          "Realizado",
          "Situação",
        ],
      ],
      body: dados.lancamentos.map((L) => [
        titulo(L),
        detalhe(L),
        L.tipo === "entrada" ? "Entrada" : "Saída",
        dataBR(L.data),
        moeda(L.valor),
        moeda(L.realizado),
        rotulos[L.tipo]?.[L.situacao] ?? L.situacao,
      ]),
      theme: "striped",
      headStyles: {
        fillColor: [39, 67, 96],
      },
      styles: {
        fontSize: 7,
        cellPadding: 3,
        overflow: "linebreak",
      },
      columnStyles: {
        0: { cellWidth: 29 },
        1: { cellWidth: 35 },
        2: { cellWidth: 17 },
        3: { cellWidth: 20 },
        4: { cellWidth: 27 },
        5: { cellWidth: 27 },
        6: { cellWidth: 25 },
      },
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index === 2) {
          const tipo = data.cell.raw;

          data.cell.styles.textColor =
            tipo === "Entrada" ? [22, 130, 80] : [190, 55, 55];
        }
      },
    });

    // Numeração das páginas
    const totalPaginas = doc.internal.getNumberOfPages();

    for (let i = 1; i <= totalPaginas; i++) {
      doc.setPage(i);

      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");

      doc.text(`Página ${i} de ${totalPaginas}`, 196, 287, { align: "right" });
    }

    // Download
    doc.save(`relatorio-financeiro-${mes}.pdf`);

  } catch (erro) {
    console.error("Erro na exportação:", erro);

    alert(`Erro ao gerar PDF: ${erro.message}`);
  }
};

const formatarMes = (mes) => {
  const [ano, numeroMes] = mes.split("-");

  const data = new Date(Number(ano), Number(numeroMes) - 1);

  return data.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
};

const mesDeHoje = () => hojeISO().slice(0, 7);

const rotulos = {
  entrada: {
    paga: "Recebido",
    parcial: "Parcial",
    atrasada: "Atrasado",
    "em aberto": "Em aberto",
  },
  saida: { paga: "Pago", atrasada: "Atrasado", "em aberto": "Em aberto" },
};

const titulo = (l) => (l.tipo === "entrada" ? l.projeto : l.descricao);

function detalhe(l) {
  if (l.tipo === "entrada") return `${l.cliente} · ${l.descricao}`;
  return l.projeto
    ? `${nomeCategoria(l.categoria)} · ${l.projeto}`
    : "Despesa do negócio";
}

export default function FluxoCaixa() {
  const [mesAtual] = useState(mesDeHoje);
  const [mes, setMes] = useState(mesAtual);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let cancelado = false;
    api(`/api/fluxo-caixa?mes=${mes}`)
      .then((dados) => {
        if (!cancelado) setResultado({ mes, dados });
      })
      .catch(() => {
        if (!cancelado)
          setResultado({
            mes,
            erro: "Não foi possível carregar o fluxo de caixa.",
          });
      });
    return () => {
      cancelado = true;
    };
  }, [mes]);

  // só vale a resposta do mês que está na tela; ao trocar de mês, volta a "Carregando"
  const atual = resultado?.mes === mes ? resultado : null;
  const dados = atual?.dados;

  return (
    <>
      <div className="cabecalho">
        <div>
          <h2>Fluxo de caixa</h2>
          <p className="sub">
            Entradas e saídas do mês, previstas e realizadas.
          </p>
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
          <button
            className="botao"
            type="button"
            onClick={() => exportarRelatorio(mes, dados)}
          >
            Exportar ralatório mensal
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
              <strong className={dados.saldo.previsto < 0 ? "negativo" : ""}>
                {moeda(dados.saldo.previsto)}
              </strong>
              <span className={dados.saldo.realizado < 0 ? "negativo" : ""}>
                Realizado: {moeda(dados.saldo.realizado)}
              </span>
              {dados.saldo.previsto < 0 && (
                <span className="negativo">
                  Mês apertado: as saídas superam as entradas.
                </span>
              )}
            </div>
          </div>

          <div className="cartao">
            <div className="titulo-cartao">
              <h3>Lançamentos do mês</h3>
            </div>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Lançamento</th>
                  <th>Projeto</th>
                  <th>Tipo</th>
                  <th>Data</th>
                  <th>Previsto</th>
                  <th>Realizado</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {dados.lancamentos.map((l) => (
                  <tr key={`${l.tipo}-${l.id}`}>
                    <td>
                      <strong>{titulo(l)}</strong>
                    </td>
                    <td>
                      <span className="sub">{detalhe(l)}</span>
                    </td>
                    <td>
                      <span className={`chip situacao ${l.tipo}`}>
                        {l.tipo === "entrada" ? "Entrada" : "Saída"}
                      </span>
                    </td>
                    <td>{dataBR(l.data)}</td>
                    <td>{moeda(l.valor)}</td>
                    <td>{moeda(l.realizado)}</td>
                    <td>
                      <span
                        className={
                          "chip situacao " + l.situacao.replace(" ", "-")
                        }
                      >
                        {rotulos[l.tipo][l.situacao]}
                      </span>
                    </td>
                  </tr>
                ))}
                {dados.lancamentos.length === 0 && (
                  <tr>
                    <td colSpan="6" className="vazio">
                      Nenhum lançamento neste mês.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
