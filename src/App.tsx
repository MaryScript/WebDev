import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { BarraAcessibilidade } from "./components/BarraAcessibilidade";
import type { Chamado, ErrosFormulario, NovoChamadoInput, RespostaErro } from "./types/chamado";

const api = new URL("/api/chamados", window.location.origin).href;

export function App() {
  // Estados do formulário
  const [laboratorio, setLaboratorio] = useState("");
  const [computador, setComputador] = useState("");
  const [descricao, setDescricao] = useState("");
  const [erros, setErros] = useState<ErrosFormulario>({});
  const [enviando, setEnviando] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [acao, setAcao] = useState<string | null>(null);
  const rascunho = useRef<NovoChamadoInput | null>(null);
  const consulta = useRef(0);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  // Estados da listagem (independentes do formulário para maior resiliência)
  const [chamados, setChamados] = useState<Chamado[]>([]);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);

  // Referências para mover o foco automaticamente ao primeiro campo inválido
  const laboratorioRef = useRef<HTMLInputElement>(null);
  const computadorRef = useRef<HTMLInputElement>(null);
  const descricaoRef = useRef<HTMLTextAreaElement>(null);

  const carregarChamados = useCallback(async () => {
    const numero = ++consulta.current;
    setCarregandoLista(true);
    setErroLista(null);

    try {
      const resposta = await fetch(api, {
        headers: { Accept: "application/json" },
      });

      if (!resposta.ok) {
        const corpo = await resposta.json().catch(() => null);
        throw new Error(
          corpo?.mensagem ??
            corpo?.message ??
            "Não foi possível atualizar a lista de chamados. Tente novamente."
        );
      }

      const dados: Chamado[] = await resposta.json();
      if (numero === consulta.current) setChamados(dados);
    } catch (erro) {
      if (numero !== consulta.current) return;
      setErroLista(
        erro instanceof Error
          ? erro.message
          : "Não foi possível atualizar a lista de chamados. Tente novamente."
      );
    } finally {
      if (numero === consulta.current) setCarregandoLista(false);
    }
  }, []);

  useEffect(() => {
    void carregarChamados();
  }, [carregarChamados]);

  function focarPrimeiroErro(novosErros: ErrosFormulario) {
    if (novosErros.laboratorio) {
      laboratorioRef.current?.focus();
    } else if (novosErros.computador) {
      computadorRef.current?.focus();
    } else if (novosErros.descricao) {
      descricaoRef.current?.focus();
    }
  }

  function validarFormulario(): ErrosFormulario {
    const novosErros: ErrosFormulario = {};

    if (!laboratorio.trim()) {
      novosErros.laboratorio = "Informe o laboratório.";
    }
    if (!computador.trim()) {
      novosErros.computador = "Informe a identificação do computador.";
    }
    if (!descricao.trim()) {
      novosErros.descricao = "Descreva o problema encontrado.";
    }

    return novosErros;
  }

  function preencher(dados: NovoChamadoInput | null) {
    setLaboratorio(dados?.laboratorio ?? "");
    setComputador(dados?.computador ?? "");
    setDescricao(dados?.descricao ?? "");
    setErros({});
    setErroEnvio(null);
    setMensagemSucesso(null);
  }

  function encerrarEdicao() {
    preencher(rascunho.current);
    rascunho.current = null;
    setEditando(null);
  }

  async function agir(chamado: Chamado, metodo: "GET" | "DELETE") {
    const excluir = metodo === "DELETE";
    if (excluir && !window.confirm(
      `Excluir o chamado #${chamado.id} de ${chamado.laboratorio} – ${chamado.computador}? Esta ação é permanente.`
    )) return;

    setAcao(excluir ? "Excluindo chamado…" : "Carregando chamado…");
    setErroEnvio(null);
    setMensagemSucesso(null);
    try {
      const resposta = await fetch(`${api}/${chamado.id}`, { method: metodo });
      if (!resposta.ok) {
        const erro: RespostaErro = await resposta.json();
        setErroEnvio(erro.mensagem ?? "Não foi possível concluir a operação.");
        if (resposta.status === 404) await carregarChamados();
        return;
      }
      if (excluir) {
        setChamados((lista) => lista.filter((item) => item.id !== chamado.id));
        setMensagemSucesso(`Chamado #${chamado.id} excluído.`);
        await carregarChamados();
      } else {
        const atual: Chamado = await resposta.json();
        rascunho.current = { laboratorio, computador, descricao };
        preencher(atual);
        setEditando(atual.id);
      }
    } catch {
      setErroEnvio("Falha de comunicação. Atualize a lista e confira o chamado.");
    } finally {
      setAcao(null);
      requestAnimationFrame(() => laboratorioRef.current?.focus());
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Trava contra clique duplo para evitar chamados duplicados
    if (enviando || acao) return;

    setMensagemSucesso(null);
    setErroEnvio(null);

    const errosValidacao = validarFormulario();
    if (Object.keys(errosValidacao).length > 0) {
      setErros(errosValidacao);
      focarPrimeiroErro(errosValidacao);
      return;
    }

    setErros({});
    setEnviando(true);

    try {
      const resposta = await fetch(editando ? `${api}/${editando}` : api, {
        method: editando ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          laboratorio: laboratorio.trim(),
          computador: computador.trim(),
          descricao: descricao.trim(),
        }),
      });

      // Trata erros de validação retornados pelo backend (422)
      if (resposta.status === 422) {
        const corpo: RespostaErro | null = await resposta.json().catch(() => null);
        const errosServidor = corpo?.campos ?? {};
        setErros(errosServidor);
        focarPrimeiroErro(errosServidor);
        setErroEnvio(corpo?.mensagem ?? "Verifique os campos destacados.");
        return;
      }

      if (resposta.status !== (editando ? 200 : 201)) {
        const corpo: RespostaErro | null = await resposta.json().catch(() => null);
        setErroEnvio(corpo?.mensagem ?? "Não foi possível salvar o chamado.");
        return;
      }

      // Sucesso: limpa o formulário e informa o usuário
      encerrarEdicao();
      setMensagemSucesso(editando ? "Chamado atualizado com sucesso." : "Chamado registrado com sucesso.");

      // Atualiza a listagem compartilhada sem perder o feedback de sucesso caso falhe
      await carregarChamados();
    } catch {
      setErroEnvio("Não foi possível confirmar o registro. Atualize a lista antes de enviar novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="app-shell">
      <BarraAcessibilidade />

      <header className="app-header">
        <div className="container">
          <h1>SOS Chamados</h1>
          <p className="subtitle">
            Registro e acompanhamento de problemas nos laboratórios — Instituto Alquimista de Aço
          </p>
        </div>
      </header>

      <main id="conteudo-principal" tabIndex={-1} className="container main-grid">
        {/* Seção de cadastro */}
        <section className="card" aria-labelledby="titulo-formulario">
          <h2 id="titulo-formulario">{editando ? `Editar chamado #${editando}` : "Abrir novo chamado"}</h2>

          <form onSubmit={handleSubmit} noValidate>
            <div className="campo-grupo">
              <label htmlFor="laboratorio">Laboratório</label>
              <input
                ref={laboratorioRef}
                id="laboratorio"
                readOnly={!!acao || enviando}
                name="laboratorio"
                type="text"
                placeholder="Ex.: Lab 03"
                value={laboratorio}
                onChange={(e) => {
                  setLaboratorio(e.target.value);
                  if (erros.laboratorio) {
                    setErros((prev) => ({ ...prev, laboratorio: undefined }));
                  }
                }}
                aria-invalid={Boolean(erros.laboratorio)}
                aria-describedby={erros.laboratorio ? "erro-laboratorio" : undefined}
                required
              />
              {erros.laboratorio && (
                <p id="erro-laboratorio" className="erro-campo" role="alert">
                  {erros.laboratorio}
                </p>
              )}
            </div>

            <div className="campo-grupo">
              <label htmlFor="computador">Identificação do computador</label>
              <input
                ref={computadorRef}
                id="computador"
                readOnly={!!acao || enviando}
                name="computador"
                type="text"
                placeholder="Ex.: PC-12"
                value={computador}
                onChange={(e) => {
                  setComputador(e.target.value);
                  if (erros.computador) {
                    setErros((prev) => ({ ...prev, computador: undefined }));
                  }
                }}
                aria-invalid={Boolean(erros.computador)}
                aria-describedby={erros.computador ? "erro-computador" : undefined}
                required
              />
              {erros.computador && (
                <p id="erro-computador" className="erro-campo" role="alert">
                  {erros.computador}
                </p>
              )}
            </div>

            <div className="campo-grupo">
              <label htmlFor="descricao">Descrição do problema</label>
              <textarea
                ref={descricaoRef}
                id="descricao"
                readOnly={!!acao || enviando}
                name="descricao"
                placeholder="Descreva o defeito observado no equipamento..."
                value={descricao}
                onChange={(e) => {
                  setDescricao(e.target.value);
                  if (erros.descricao) {
                    setErros((prev) => ({ ...prev, descricao: undefined }));
                  }
                }}
                aria-invalid={Boolean(erros.descricao)}
                aria-describedby={erros.descricao ? "erro-descricao" : undefined}
                required
              />
              {erros.descricao && (
                <p id="erro-descricao" className="erro-campo" role="alert">
                  {erros.descricao}
                </p>
              )}
            </div>

            <div className="acoes-formulario">
              <button type="submit" className="btn btn-primario" disabled={enviando || !!acao}>
                {enviando ? "Salvando..." : editando ? "Salvar alterações" : "Registrar chamado"}
              </button>
              {editando && (
                <button type="button" className="btn btn-secundario" disabled={enviando}
                  onClick={() => { encerrarEdicao(); laboratorioRef.current?.focus(); }}>
                  Cancelar edição
                </button>
              )}
            </div>

            <div className="status-regiao" aria-live="polite">
              {acao && <p>{acao}</p>}
              {mensagemSucesso && (
                <div className="feedback feedback-sucesso" role="status">
                  <p>{mensagemSucesso}</p>
                </div>
              )}

              {erroEnvio && (
                <div className="feedback feedback-erro" role="alert">
                  <p>{erroEnvio}</p>
                </div>
              )}
            </div>
          </form>
        </section>

        {/* Seção de listagem */}
        <section className="card" aria-labelledby="titulo-lista">
          <div className="lista-cabecalho">
            <h2 id="titulo-lista">
              Chamados registrados ({chamados.length})
            </h2>
            <button
              type="button"
              className="btn btn-secundario"
              onClick={() => void carregarChamados()}
              disabled={carregandoLista || enviando || !!acao}
            >
              {carregandoLista ? "Atualizando..." : "Atualizar"}
            </button>
          </div>

          <div aria-live="polite">
            {carregandoLista && (
              <p className="aviso-status">Carregando chamados...</p>
            )}

            {erroLista && (
              <div className="feedback feedback-erro" role="alert">
                <p>{erroLista}</p>
                {chamados.length > 0 && (
                  <p className="nota-secundaria">Exibindo a última consulta bem-sucedida.</p>
                )}
              </div>
            )}

            {!carregandoLista && !erroLista && chamados.length === 0 && (
              <p className="estado-vazio">Nenhum chamado registrado até o momento.</p>
            )}

            {chamados.length > 0 && (
              <ul className="chamados-lista">
                {chamados.map((chamado) => (
                  <li key={chamado.id} className="chamado-item">
                    <div className="chamado-meta">
                      <span className="badge">{chamado.laboratorio}</span>
                      <span className="pc-id">{chamado.computador}</span>
                    </div>
                    <p className="chamado-descricao">{chamado.descricao}</p>
                    <div className="acoes-chamado">
                      <span>#{chamado.id}</span>
                      <button type="button" className="btn btn-secundario"
                        aria-label={`Editar chamado #${chamado.id}`}
                        disabled={!!acao || enviando || !!editando || carregandoLista}
                        onClick={() => void agir(chamado, "GET")}>Editar</button>
                      <button type="button" className="btn btn-secundario excluir"
                        aria-label={`Excluir chamado #${chamado.id}`}
                        disabled={!!acao || enviando || !!editando || carregandoLista}
                        onClick={() => void agir(chamado, "DELETE")}>Excluir</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
