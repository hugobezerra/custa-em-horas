/**
 * Custa em Horas — Cálculo de tempo de trabalho, formatação BRL e
 * persistência 100% local (sem rede, sem servidor e sem coleta de dados).
 */
(function () {
  "use strict";

  const STORAGE_BASE = "custa_em_horas_base_v1";
  const STORAGE_HIST = "custa_em_horas_hist_v1";

  const inputSalario = document.getElementById("salario");
  const inputHoras = document.getElementById("horas");
  const inputPreco = document.getElementById("preco");
  const inputDescricao = document.getElementById("descricao");

  const badgeSalvo = document.getElementById("badge-salvo");
  const valorHoraPreview = document.getElementById("valor-hora-preview");
  const erroBox = document.getElementById("mensagem-erro");

  const resultadoBox = document.getElementById("resultado-box");
  const resultadoTitulo = document.getElementById("resultado-titulo");
  const resultadoTexto = document.getElementById("resultado-texto");
  const resultadoDetalhe = document.getElementById("resultado-detalhe");

  const listaHistorico = document.getElementById("lista-historico");
  const historicoVazio = document.getElementById("historico-vazio");
  const btnLimparHistorico = document.getElementById("btn-limpar-historico");

  let ultimoCalculoValido = null;

  // Formata número para moeda Real brasileiro (ex.: 2400 -> "R$ 2.400,00")
  function formatarBRL(valor) {
    return valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  // Converte texto em Real brasileiro (ex.: "R$ 1.299,90") em número float
  function parseBRL(texto) {
    if (!texto) return 0;
    const limpo = texto.replace(/[^\d,]/g, "").replace(",", ".");
    const num = parseFloat(limpo);
    return Number.isFinite(num) ? num : 0;
  }

  // Aplica máscara de centavos em tempo real enquanto o usuário digita
  function aplicarMascaraMoeda(input) {
    const apenasDigitos = input.value.replace(/\D/g, "");
    if (!apenasDigitos) {
      input.value = "";
      return;
    }
    const valorNumerico = parseInt(apenasDigitos, 10) / 100;
    input.value = formatarBRL(valorNumerico);
  }

  // Converte horas decimais para "X horas e Y minutos" com arredondamento consistente
  function formatarTempoTrabalho(horasTotaisDecimais) {
    const minutosTotaisArredondados = Math.round(horasTotaisDecimais * 60);
    const horas = Math.floor(minutosTotaisArredondados / 60);
    const minutos = minutosTotaisArredondados % 60;

    if (horas === 0 && minutos === 0) {
      return "menos de 1 minuto";
    }

    const partes = [];
    if (horas > 0) {
      partes.push(horas === 1 ? "1 hora" : `${horas} horas`);
    }
    if (minutos > 0) {
      partes.push(minutos === 1 ? "1 minuto" : `${minutos} minutos`);
    }

    return partes.join(" e ");
  }

  // Exibe mensagem de erro e esconde o cartão de resultado anterior
  function mostrarErro(mensagem) {
    erroBox.textContent = mensagem;
    erroBox.hidden = false;
    resultadoBox.hidden = true;
    ultimoCalculoValido = null;
  }

  // Limpa mensagens de erro
  function limparErro() {
    erroBox.hidden = true;
    erroBox.textContent = "";
  }

  // Calcula o valor por hora e o tempo correspondente ao preço informado
  function atualizarCalculo() {
    const salario = parseBRL(inputSalario.value);
    const horasMes = parseFloat(String(inputHoras.value).replace(",", "."));
    const preco = parseBRL(inputPreco.value);

    if (salario > 0 && Number.isFinite(horasMes) && horasMes > 0) {
      const valorHora = salario / horasMes;
      valorHoraPreview.innerHTML = `Valor estimado da sua hora: <strong>${formatarBRL(valorHora)}</strong>`;
    } else {
      valorHoraPreview.innerHTML = `Valor estimado da sua hora: <strong>—</strong>`;
    }

    if (!inputPreco.value.trim()) {
      limparErro();
      resultadoBox.hidden = true;
      ultimoCalculoValido = null;
      return;
    }

    if (salario <= 0) {
      mostrarErro("Informe seu salário líquido mensal acima de R$ 0,00.");
      return;
    }

    if (!Number.isFinite(horasMes) || horasMes <= 0) {
      mostrarErro("Informe uma quantidade válida de horas trabalhadas por mês (maior que zero).");
      return;
    }

    if (preco <= 0) {
      mostrarErro("Informe um preço válido maior que R$ 0,00.");
      return;
    }

    limparErro();

    const valorHora = salario / horasMes;
    const tempoEmHoras = preco / valorHora;
    const tempoFormatado = formatarTempoTrabalho(tempoEmHoras);
    const descricao = inputDescricao.value.trim();

    resultadoTitulo.textContent = descricao
      ? `Para comprar "${descricao}":`
      : "Para pagar essa compra:";

    resultadoTexto.textContent = `Isso custa ${tempoFormatado} do seu trabalho.`;
    resultadoDetalhe.textContent = `${formatarBRL(preco)} ÷ ${formatarBRL(valorHora)}/hora`;
    resultadoBox.hidden = false;

    ultimoCalculoValido = {
      id: Date.now(),
      descricao: descricao || "Compra sem descrição",
      preco: formatarBRL(preco),
      tempo: tempoFormatado,
      data: new Date().toLocaleDateString("pt-BR"),
    };
  }

  // Salva salário e horas mensais apenas no dispositivo
  function salvarBaseLocal() {
    const salario = parseBRL(inputSalario.value);
    const horasMes = parseFloat(String(inputHoras.value).replace(",", "."));

    if (salario <= 0 || !Number.isFinite(horasMes) || horasMes <= 0) {
      mostrarErro("Preencha um salário líquido e horas mensais válidos antes de salvar.");
      return;
    }

    limparErro();
    localStorage.setItem(STORAGE_BASE, JSON.stringify({ salario, horasMes }));
    badgeSalvo.hidden = false;
  }

  // Carrega dados base salvos anteriormente
  function carregarBaseLocal() {
    try {
      const salvo = JSON.parse(localStorage.getItem(STORAGE_BASE));
      if (salvo && salvo.salario > 0 && salvo.horasMes > 0) {
        inputSalario.value = formatarBRL(salvo.salario);
        inputHoras.value = salvo.horasMes;
        badgeSalvo.hidden = false;
      }
    } catch (_) {}
  }

  // Remove dados salvos e limpa os campos da base
  function limparBaseLocal() {
    localStorage.removeItem(STORAGE_BASE);
    inputSalario.value = "";
    inputHoras.value = "";
    badgeSalvo.hidden = true;
    atualizarCalculo();
  }

  // Lê histórico local do dispositivo
  function obterHistorico() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_HIST)) || [];
    } catch (_) {
      return [];
    }
  }

  // Atualiza lista de histórico na tela
  function renderizarHistorico() {
    const itens = obterHistorico();
    listaHistorico.innerHTML = "";

    if (itens.length === 0) {
      historicoVazio.hidden = false;
      btnLimparHistorico.hidden = true;
      return;
    }

    historicoVazio.hidden = true;
    btnLimparHistorico.hidden = false;

    itens.forEach((item) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const info = document.createElement("div");
      info.className = "history-main";

      const titulo = document.createElement("span");
      titulo.className = "history-title";
      titulo.textContent = `${item.descricao} — ${item.tempo}`;

      const sub = document.createElement("span");
      sub.className = "history-sub";
      sub.textContent = `${item.preco} • ${item.data}`;

      info.appendChild(titulo);
      info.appendChild(sub);

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn-delete-item";
      btnDel.setAttribute("aria-label", `Excluir ${item.descricao}`);
      btnDel.textContent = "×";
      btnDel.addEventListener("click", () => {
        const atualizados = obterHistorico().filter((h) => h.id !== item.id);
        localStorage.setItem(STORAGE_HIST, JSON.stringify(atualizados));
        renderizarHistorico();
      });

      li.appendChild(info);
      li.appendChild(btnDel);
      listaHistorico.appendChild(li);
    });
  }

  // Salva o cálculo atual no histórico local
  function salvarNoHistorico() {
    if (!ultimoCalculoValido) return;
    const itens = obterHistorico();
    itens.unshift(ultimoCalculoValido);
    localStorage.setItem(STORAGE_HIST, JSON.stringify(itens.slice(0, 30)));
    renderizarHistorico();
  }

  // Eventos de digitação e botões
  inputSalario.addEventListener("input", () => {
    aplicarMascaraMoeda(inputSalario);
    badgeSalvo.hidden = true;
    atualizarCalculo();
  });

  inputHoras.addEventListener("input", () => {
    badgeSalvo.hidden = true;
    atualizarCalculo();
  });

  inputPreco.addEventListener("input", () => {
    aplicarMascaraMoeda(inputPreco);
    atualizarCalculo();
  });

  inputDescricao.addEventListener("input", atualizarCalculo);

  document.getElementById("btn-salvar-base").addEventListener("click", salvarBaseLocal);
  document.getElementById("btn-limpar-base").addEventListener("click", limparBaseLocal);
  document.getElementById("btn-salvar-historico").addEventListener("click", salvarNoHistorico);

  document.getElementById("btn-limpar-compra").addEventListener("click", () => {
    inputPreco.value = "";
    inputDescricao.value = "";
    limparErro();
    resultadoBox.hidden = true;
    ultimoCalculoValido = null;
    inputPreco.focus();
  });

  btnLimparHistorico.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_HIST);
    renderizarHistorico();
  });

  // Inicialização
  carregarBaseLocal();
  renderizarHistorico();
  atualizarCalculo();
})();