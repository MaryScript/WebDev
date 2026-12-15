import { useEffect, useState } from "react";

const tamanhos = { menor: "87.5%", normal: "100%", maior: "125%" };
type TamanhoFonte = keyof typeof tamanhos;

export function BarraAcessibilidade() {
  const [tamanho, setTamanho] = useState<TamanhoFonte>(() => {
    const salvo = localStorage.getItem("sos-chamados:fonte");
    return salvo === "menor" || salvo === "maior" ? salvo : "normal";
  });
  const [altoContraste, setAltoContraste] = useState(
    () => localStorage.getItem("sos-chamados:contraste") === "true",
  );

  useEffect(() => {
    const raiz = document.documentElement;
    raiz.style.fontSize = tamanhos[tamanho];
    if (altoContraste) {
      raiz.dataset.theme = "alto-contraste";
    } else {
      delete raiz.dataset.theme;
    }
    localStorage.setItem("sos-chamados:fonte", tamanho);
    localStorage.setItem("sos-chamados:contraste", String(altoContraste));
  }, [tamanho, altoContraste]);

  return (
    <div className="a11y-bar">
      <div className="container a11y-bar-inner">
        <a className="skip-link" href="#conteudo-principal">
          Pular para o conteúdo principal
        </a>
        <div className="a11y-controles">
          <div className="a11y-grupo" role="group" aria-label="Tamanho da fonte">
            <button type="button" className="a11y-btn" aria-label="Fonte menor"
              aria-pressed={tamanho === "menor"} onClick={() => setTamanho("menor")}>A−</button>
            <button type="button" className="a11y-btn" aria-label="Fonte padrão"
              aria-pressed={tamanho === "normal"} onClick={() => setTamanho("normal")}>A</button>
            <button type="button" className="a11y-btn" aria-label="Fonte maior"
              aria-pressed={tamanho === "maior"} onClick={() => setTamanho("maior")}>A+</button>
          </div>
          <button
            type="button"
            className="a11y-btn a11y-btn-contraste"
            aria-pressed={altoContraste}
            onClick={() => setAltoContraste(!altoContraste)}
          >
            Alto contraste
          </button>
        </div>
      </div>
    </div>
  );
}
