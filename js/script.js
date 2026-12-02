// dados fictícios, apenas para demonstração
const papeloes = [
  { id: 'B1', nome: 'Onda B simples', onda: 'B', gramatura: 340, custoM2: 2.10 },
  { id: 'B2', nome: 'Onda B reforçada', onda: 'B', gramatura: 420, custoM2: 2.85 },
  { id: 'C1', nome: 'Onda C simples', onda: 'C', gramatura: 410, custoM2: 2.60 },
  { id: 'C2', nome: 'Onda C reforçada', onda: 'C', gramatura: 500, custoM2: 3.20 },
  { id: 'BC', nome: 'Parede dupla BC', onda: 'BC', gramatura: 600, custoM2: 3.80 },
];

// preço por kg em cada faixa de peso do item: à vista, 28, 45 e 60 dias
const colunasPrazo = ['À vista', '28 dias', '45 dias', '60 dias'];
const diasColuna = [0, 28, 45, 60];
const faixas = [
  { minimo: 0, precos: [15.90, 16.25, 16.50, 16.90] },
  { minimo: 200, precos: [14.80, 15.10, 15.35, 15.70] },
  { minimo: 500, precos: [13.90, 14.15, 14.35, 14.70] },
  { minimo: 1000, precos: [13.20, 13.45, 13.65, 14.00] },
  { minimo: 3000, precos: [12.80, 13.05, 13.25, 13.60] },
];

// prazos parcelados usam o prazo médio em dias
const prazos = [
  { nome: 'À vista', dias: 0 },
  { nome: '28 dias', dias: 28 },
  { nome: '28/35 dias', dias: 31.5 },
  { nome: '28/35/42 dias', dias: 35 },
  { nome: '30/45 dias', dias: 37.5 },
  { nome: '35/42 dias', dias: 38.5 },
  { nome: '45 dias', dias: 45 },
  { nome: '30/45/60 dias', dias: 45 },
  { nome: '60 dias', dias: 60 },
];

const adicionalCores = [0, 4, 7, 10]; // % sobre o preço por kg
const adicionalCorteVinco = 5;
const folgaOnda = { B: 3, C: 4, BC: 7 }; // mm por painel
const abaCola = { B: 30, C: 35, BC: 40 }; // mm
const pedidoMinimo = 500; // caixas
const perdaChapa = 5; // %
const outrosCustos = 18; // % do preço (impostos, comissão, frete, insumos)
const margemMinima = 2.40; // R$ por kg

const nomesModelo = {
  maleta: 'Caixa maleta',
  meia: 'Meia maleta',
  sobreposta: 'Caixa abas sobrepostas',
  chapa: 'Chapa',
  planificado: 'Corte e vinco',
};

const campos = {
  cliente: document.querySelector('#cliente'),
  prazo: document.querySelector('#prazo'),
  modelo: document.querySelector('#modelo'),
  comprimento: document.querySelector('#comprimento'),
  largura: document.querySelector('#largura'),
  altura: document.querySelector('#altura'),
  papelao: document.querySelector('#papelao'),
  quantidade: document.querySelector('#quantidade'),
  cores: document.querySelector('#cores'),
  desconto: document.querySelector('#desconto'),
  corteVinco: document.querySelector('#corte-vinco'),
  descricao: document.querySelector('#descricao'),
};

const formulario = document.querySelector('.formulario');
const svg = document.querySelector('#chapa');
const aviso = document.querySelector('#aviso');
const caixaMargem = document.querySelector('#margem');
const mostrarMargem = document.querySelector('#mostrar-margem');
const listaItens = document.querySelector('#lista-itens');
const textoOrcamento = document.querySelector('#texto');
const mensagem = document.querySelector('#mensagem');

let itens = carregarItens();
let ultimoCalculo = null;

function moeda(valor, casas = 2) {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

function numero(valor, casas = 0) {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

function precoCaixa(valor) {
  // caixa barata precisa de 3 casas para não perder centavos no total
  return moeda(valor, valor < 10 ? 3 : 2);
}

function lerFormulario() {
  return {
    modelo: campos.modelo.value,
    comprimento: parseFloat(campos.comprimento.value) || 0,
    largura: parseFloat(campos.largura.value) || 0,
    altura: parseFloat(campos.altura.value) || 0,
    papelao: campos.papelao.value,
    quantidade: Math.round(parseFloat(campos.quantidade.value) || 0),
    cores: Number(campos.cores.value),
    corteVinco: campos.corteVinco.checked,
    desconto: parseFloat(campos.desconto.value) || 0,
    descricao: campos.descricao.value.trim(),
  };
}

// calcula o tamanho da chapa aberta e onde ficam os vincos
function calcularChapa(item, papelao) {
  const { comprimento, largura, altura } = item;

  if (item.modelo === 'chapa' || item.modelo === 'planificado') {
    if (comprimento <= 0 || largura <= 0) return null;
    return { comprimento, largura, vincosX: [], vincosY: [] };
  }

  if (comprimento <= 0 || largura <= 0 || altura <= 0) return null;

  const folga = folgaOnda[papelao.onda];
  const aba = abaCola[papelao.onda];
  const painelC = comprimento + folga;
  const painelL = largura + folga;
  const corpo = altura + 2 * folga;

  // aba de cola + C + L + C + L
  const totalComprimento = aba + 2 * painelC + 2 * painelL;
  const vincosX = [aba, aba + painelC, aba + painelC + painelL, aba + 2 * painelC + painelL];

  // na maleta cada aba tem metade da largura; na sobreposta, a largura inteira
  const tamanhoAba = item.modelo === 'sobreposta' ? painelL : painelL / 2;

  if (item.modelo === 'meia') {
    return { comprimento: totalComprimento, largura: corpo + tamanhoAba, vincosX, vincosY: [tamanhoAba] };
  }

  return {
    comprimento: totalComprimento,
    largura: corpo + 2 * tamanhoAba,
    vincosX,
    vincosY: [tamanhoAba, tamanhoAba + corpo],
  };
}

function buscarFaixa(kg) {
  let indice = 0;
  faixas.forEach((faixa, i) => {
    if (kg >= faixa.minimo) indice = i;
  });
  return indice;
}

// acha o preço entre as colunas da tabela conforme o prazo médio
function precoNoPrazo(precos, dias) {
  for (let i = 1; i < diasColuna.length; i++) {
    if (dias <= diasColuna[i]) {
      const proporcao = (dias - diasColuna[i - 1]) / (diasColuna[i] - diasColuna[i - 1]);
      return precos[i - 1] + (precos[i] - precos[i - 1]) * proporcao;
    }
  }
  return precos[precos.length - 1];
}

function calcular(item, indicePrazo) {
  const papelao = papeloes.find((p) => p.id === item.papelao);
  const chapa = calcularChapa(item, papelao);
  if (!chapa || item.quantidade <= 0) return null;

  const area = (chapa.comprimento * chapa.largura) / 1000000; // m²
  const peso = (area * papelao.gramatura) / 1000; // kg por caixa
  const pesoTotal = peso * item.quantidade;

  const faixa = buscarFaixa(pesoTotal);
  const precoTabela = precoNoPrazo(faixas[faixa].precos, prazos[indicePrazo].dias);
  const adicional = adicionalCores[item.cores] + (item.corteVinco ? adicionalCorteVinco : 0);
  const precoKg = precoTabela * (1 + adicional / 100) * (1 - item.desconto / 100);

  const unitario = peso * precoKg;
  const total = unitario * item.quantidade;

  // margem de contribuição por kg: preço - chapa com perda - outros custos
  const custoChapaKg = papelao.custoM2 / (papelao.gramatura / 1000) / (1 - perdaChapa / 100);
  const outrosKg = (precoKg * outrosCustos) / 100;
  const margemKg = precoKg - custoChapaKg - outrosKg;

  return {
    papelao, chapa, area, peso, pesoTotal, faixa, precoTabela, adicional,
    precoKg, unitario, total, custoChapaKg, outrosKg, margemKg,
    abaixoMinimo: item.quantidade < pedidoMinimo,
  };
}

function nomeFaixa(indice) {
  const inicio = faixas[indice].minimo;
  const proxima = faixas[indice + 1];

  if (!proxima) return `${numero(inicio)} kg ou mais`;
  if (inicio === 0) return `até ${numero(proxima.minimo - 1)} kg`;
  return `${numero(inicio)} a ${numero(proxima.minimo - 1)} kg`;
}

function mostrarAviso(r) {
  const avisos = [];
  let cor = 'verde';

  if (r.abaixoMinimo) {
    avisos.push(`Abaixo do pedido mínimo de ${numero(pedidoMinimo)} caixas.`);
    cor = 'amarelo-aviso';
  }
  if (r.margemKg < margemMinima) {
    avisos.push('Margem abaixo do mínimo.');
    cor = 'amarelo-aviso';
  }

  if (r.margemKg <= 0) {
    cor = 'vermelho';
    aviso.innerText = 'Preço não cobre a chapa e os custos. Não fechar.';
  } else if (cor === 'amarelo-aviso') {
    aviso.innerText = avisos.join(' ') + ' Pode fechar com aprovação.';
  } else {
    aviso.innerText = 'Preço dentro da política. Pode fechar.';
  }

  aviso.className = 'aviso ' + cor;
}

function mostrarMargemDetalhada(r) {
  caixaMargem.innerHTML = `
    <table>
      <tr><td>Preço de venda</td><td>${moeda(r.precoKg)}/kg</td></tr>
      <tr><td>Chapa com ${perdaChapa}% de perda</td><td>− ${moeda(r.custoChapaKg)}/kg</td></tr>
      <tr><td>Outros custos (${outrosCustos}%)</td><td>− ${moeda(r.outrosKg)}/kg</td></tr>
      <tr><td><b>Margem de contribuição</b></td><td><b>${moeda(r.margemKg)}/kg</b></td></tr>
      <tr><td>Margem no item</td><td>${moeda(r.margemKg * r.pesoTotal)}</td></tr>
    </table>`;
}

function ajustarCampos() {
  const modelo = campos.modelo.value;
  const semAltura = modelo === 'chapa' || modelo === 'planificado';

  document.querySelector('#rotulo-altura').style.display = semAltura ? 'none' : '';

  if (modelo === 'planificado') {
    campos.corteVinco.checked = true;
    document.querySelector('#dica-medidas').innerText = 'Medida da chapa aberta, tirada do desenho da faca.';
  } else if (modelo === 'chapa') {
    document.querySelector('#dica-medidas').innerText = 'Medida final da chapa cortada.';
  } else {
    document.querySelector('#dica-medidas').innerText = 'Medidas internas. A folga da onda e a aba de cola entram no cálculo.';
  }
}

function atualizarResultado() {
  ajustarCampos();

  const r = calcular(lerFormulario(), Number(campos.prazo.value));
  ultimoCalculo = r;

  const ids = ['preco-unitario', 'preco-total', 'preco-kg', 'peso-caixa', 'peso-item', 'faixa'];

  if (!r) {
    ids.forEach((id) => (document.querySelector('#' + id).innerText = '—'));
    aviso.innerText = 'Preencha as medidas e a quantidade.';
    aviso.className = 'aviso';
    document.querySelector('#info-chapa').innerText = '';
    caixaMargem.innerHTML = '';
    desenharChapa(null);
    return;
  }

  document.querySelector('#preco-unitario').innerText = precoCaixa(r.unitario);
  document.querySelector('#preco-total').innerText = moeda(r.total);
  document.querySelector('#preco-kg').innerText = moeda(r.precoKg);
  document.querySelector('#peso-caixa').innerText = numero(r.peso * 1000) + ' g';
  document.querySelector('#peso-item').innerText = numero(r.pesoTotal, 1) + ' kg';
  document.querySelector('#faixa').innerText = nomeFaixa(r.faixa);

  let info = `Chapa ${numero(r.chapa.comprimento)} × ${numero(r.chapa.largura)} mm · ${numero(r.area, 3)} m² · ${r.papelao.nome}`;
  if (r.adicional > 0) info += ` · adicional de ${r.adicional}%`;
  document.querySelector('#info-chapa').innerText = info;

  mostrarAviso(r);
  mostrarMargemDetalhada(r);
  desenharChapa(r);
}

// desenha a chapa aberta com os vincos (tracejado) e os cortes das abas
function desenharChapa(r) {
  const largura = svg.clientWidth;
  const altura = svg.clientHeight;

  if (!r) {
    svg.innerHTML = `<text x="${largura / 2}" y="${altura / 2}" text-anchor="middle" fill="#b2b2b2" font-size="14">Informe as medidas para ver a chapa</text>`;
    return;
  }

  const margem = 40;
  const escala = Math.min((largura - margem * 2) / r.chapa.comprimento, (altura - margem * 2) / r.chapa.largura);
  const w = r.chapa.comprimento * escala;
  const h = r.chapa.largura * escala;
  const x = (largura - w) / 2;
  const y = (altura - h) / 2;

  let desenho = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c9a36b" stroke="#8a6a3c" stroke-width="1.5" />`;

  r.chapa.vincosX.forEach((v) => {
    const px = x + v * escala;
    desenho += `<line x1="${px}" x2="${px}" y1="${y}" y2="${y + h}" stroke="#6b4f28" stroke-dasharray="5 4" />`;

    // corte entre as abas
    if (r.chapa.vincosY.length > 1) {
      desenho += `<line x1="${px}" x2="${px}" y1="${y}" y2="${y + r.chapa.vincosY[0] * escala}" stroke="#111" stroke-width="2" />`;
    }
    if (r.chapa.vincosY.length > 0) {
      const ultimo = r.chapa.vincosY[r.chapa.vincosY.length - 1];
      desenho += `<line x1="${px}" x2="${px}" y1="${y + ultimo * escala}" y2="${y + h}" stroke="#111" stroke-width="2" />`;
    }
  });

  r.chapa.vincosY.forEach((v) => {
    const py = y + v * escala;
    desenho += `<line x1="${x}" x2="${x + w}" y1="${py}" y2="${py}" stroke="#6b4f28" stroke-dasharray="5 4" />`;
  });

  // cotas
  desenho += `<text x="${x + w / 2}" y="${y - 12}" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">${numero(r.chapa.comprimento)} mm</text>`;
  desenho += `<text transform="translate(${x - 12} ${y + h / 2}) rotate(-90)" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">${numero(r.chapa.largura)} mm</text>`;

  svg.innerHTML = desenho;
}

function descreverMedida(item) {
  if (item.modelo === 'chapa' || item.modelo === 'planificado') {
    return `${numero(item.comprimento)} × ${numero(item.largura)} mm`;
  }
  return `${numero(item.comprimento)} × ${numero(item.largura)} × ${numero(item.altura)} mm`;
}

function descreverCores(cores) {
  if (cores === 0) return 'sem impressão';
  return cores === 1 ? '1 cor' : `${cores} cores`;
}

function criarCelula(linha, texto, classe) {
  const celula = document.createElement('td');
  celula.innerText = texto;
  if (classe) celula.className = classe;
  linha.appendChild(celula);
  return celula;
}

function mostrarItens() {
  const indicePrazo = Number(campos.prazo.value);
  listaItens.innerHTML = '';

  if (itens.length === 0) {
    listaItens.innerHTML = '<p class="vazio">Nenhum item ainda. Monte a caixa e clique em "Adicionar ao orçamento".</p>';
    textoOrcamento.innerText = '';
    return;
  }

  const tabela = document.createElement('table');
  tabela.className = 'tabela';
  tabela.innerHTML = '<thead><tr><th>#</th><th>Item</th><th class="direita">Qtd.</th><th class="direita">Unitário</th><th class="direita">Total</th><th></th></tr></thead>';

  const corpo = document.createElement('tbody');
  let soma = 0;

  itens.forEach((item, i) => {
    const r = calcular(item, indicePrazo);
    if (!r) return;
    soma += r.total;

    const linha = document.createElement('tr');
    criarCelula(linha, i + 1);
    criarCelula(linha, `${item.descricao || nomesModelo[item.modelo]} · ${descreverMedida(item)} · ${r.papelao.nome} · ${descreverCores(item.cores)}`);
    criarCelula(linha, numero(item.quantidade), 'direita');
    criarCelula(linha, precoCaixa(r.unitario), 'direita');
    criarCelula(linha, moeda(r.total), 'direita');

    const botao = document.createElement('button');
    botao.className = 'botao remover';
    botao.innerText = 'Remover';
    botao.addEventListener('click', () => {
      itens.splice(i, 1);
      salvarItens();
      mostrarItens();
    });
    criarCelula(linha, '').appendChild(botao);

    corpo.appendChild(linha);
  });

  tabela.appendChild(corpo);

  const rodape = document.createElement('tfoot');
  const linhaTotal = document.createElement('tr');
  criarCelula(linhaTotal, '');
  criarCelula(linhaTotal, `Total (${prazos[indicePrazo].nome})`);
  criarCelula(linhaTotal, '');
  criarCelula(linhaTotal, '');
  criarCelula(linhaTotal, moeda(soma), 'direita');
  criarCelula(linhaTotal, '');
  rodape.appendChild(linhaTotal);
  tabela.appendChild(rodape);

  listaItens.appendChild(tabela);
  textoOrcamento.innerText = montarTexto();
}

// texto pronto para colar no WhatsApp ou no e-mail
function montarTexto() {
  const indicePrazo = Number(campos.prazo.value);
  const cliente = campos.cliente.value.trim();
  const linhas = ['*Embalagens Modelo · Orçamento*'];
  let soma = 0;

  if (cliente) linhas.push(`Cliente: ${cliente}`);
  linhas.push(`Data: ${new Date().toLocaleDateString('pt-BR')}`, '');

  itens.forEach((item, i) => {
    const r = calcular(item, indicePrazo);
    if (!r) return;
    soma += r.total;

    linhas.push(`${i + 1}) ${item.descricao || nomesModelo[item.modelo]} ${descreverMedida(item)}`);
    linhas.push(`   ${r.papelao.nome} · ${descreverCores(item.cores)}`);
    linhas.push(`   ${numero(item.quantidade)} un × ${precoCaixa(r.unitario)} = ${moeda(r.total)}`);
  });

  linhas.push('', `*Total: ${moeda(soma)}*`, `Pagamento: ${prazos[indicePrazo].nome}`, 'Validade: 7 dias');
  return linhas.join('\n');
}

function salvarItens() {
  try {
    localStorage.setItem('orcamento-itens', JSON.stringify(itens));
  } catch (erro) {
    // sem localStorage o orçamento só vale enquanto a página estiver aberta
  }
}

function carregarItens() {
  try {
    return JSON.parse(localStorage.getItem('orcamento-itens')) || [];
  } catch (erro) {
    return [];
  }
}

function montarTabelaPrecos() {
  const tabela = document.querySelector('#tabela-precos');
  let html = '<thead><tr><th>Peso do item</th>';
  colunasPrazo.forEach((coluna) => (html += `<th class="direita">${coluna}</th>`));
  html += '</tr></thead><tbody>';

  faixas.forEach((faixa, i) => {
    html += `<tr><td>${nomeFaixa(i)}</td>`;
    faixa.precos.forEach((preco) => (html += `<td class="direita">${moeda(preco)}</td>`));
    html += '</tr>';
  });

  tabela.innerHTML = html + '</tbody>';
}

function preencherOpcoes() {
  papeloes.forEach((p) => {
    campos.papelao.add(new Option(`${p.nome} · ${p.gramatura} g/m²`, p.id));
  });
  prazos.forEach((p, i) => {
    campos.prazo.add(new Option(p.nome, i));
  });
  campos.prazo.value = '1';
}

formulario.addEventListener('input', atualizarResultado);
formulario.addEventListener('change', atualizarResultado);
campos.prazo.addEventListener('change', mostrarItens);
campos.cliente.addEventListener('input', mostrarItens);

mostrarMargem.addEventListener('change', () => {
  caixaMargem.classList.toggle('visivel', mostrarMargem.checked);
});

document.querySelector('#adicionar').addEventListener('click', () => {
  const item = lerFormulario();

  if (!calcular(item, Number(campos.prazo.value))) {
    aviso.innerText = 'Confira as medidas e a quantidade antes de adicionar.';
    return;
  }

  itens.push(item);
  salvarItens();
  campos.descricao.value = '';
  mostrarItens();
});

document.querySelector('#limpar').addEventListener('click', () => {
  campos.comprimento.value = '';
  campos.largura.value = '';
  campos.altura.value = '';
  campos.quantidade.value = '';
  campos.desconto.value = 0;
  atualizarResultado();
  campos.comprimento.focus();
});

document.querySelector('#novo').addEventListener('click', () => {
  itens = [];
  salvarItens();
  campos.cliente.value = '';
  mensagem.innerText = '';
  mostrarItens();
});

document.querySelector('#copiar').addEventListener('click', async () => {
  if (itens.length === 0) {
    mensagem.innerText = 'Adicione ao menos um item.';
    return;
  }

  try {
    await navigator.clipboard.writeText(montarTexto());
    mensagem.innerText = 'Texto copiado.';
  } catch (erro) {
    mensagem.innerText = 'Não foi possível copiar. Copie o texto abaixo.';
  }
});

// redesenha a chapa quando a tela muda de tamanho
new ResizeObserver(() => desenharChapa(ultimoCalculo)).observe(svg);

preencherOpcoes();
montarTabelaPrecos();
atualizarResultado();
mostrarItens();
