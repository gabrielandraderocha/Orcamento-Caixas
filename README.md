# 📦 Orçamento de Caixas

Calculadora de orçamento de caixas de papelão ondulado, feita para o vendedor passar o preço na hora da venda.

> Os papelões, preços e custos usados no projeto são fictícios, apenas para demonstração.

## 📖 Objetivo

Transformar a regra de preço de uma fábrica de embalagens em uma ferramenta simples, praticando:

- Cálculo da chapa aberta a partir das medidas da caixa
- Tabela de preço por faixa de peso e por prazo de pagamento
- Manipulação do DOM e eventos
- Desenho em SVG feito pelo JavaScript
- localStorage para guardar o orçamento

## ⚙️ Funcionalidades

- Modelos: caixa maleta, meia maleta, abas sobrepostas, chapa lisa e corte e vinco
- Cálculo da chapa com folga da onda e aba de cola
- Desenho da chapa aberta com vincos e medidas
- Peso por caixa e peso total do item
- Preço por kg conforme a faixa de peso do item
- Prazos à vista, 28, 45, 60 dias e parcelados (28/35/42, 30/45/60 etc.) pelo prazo médio
- Adicional por cores de impressão e por corte e vinco
- Desconto com aviso quando a margem fica abaixo do mínimo
- Aviso de pedido abaixo do mínimo de 500 caixas (pode ser aprovado)
- Orçamento com vários itens e texto pronto para copiar e enviar

## 🧮 Como o preço é calculado

```
chapa (mm)       = medidas da caixa + folga da onda + aba de cola
peso da caixa    = área da chapa (m²) × gramatura do papelão
peso do item     = peso da caixa × quantidade
preço por kg     = tabela (faixa de peso + prazo) + adicionais − desconto
preço da caixa   = peso da caixa × preço por kg
```

## 🚀 Tecnologias

- HTML5
- CSS3
- JavaScript

## 📁 Estrutura

```
Orcamento-Caixas/
│
├── index.html
├── css/
│   └── style.css
│
└── js/
    └── script.js
```

## 👨‍💻 Autor

Gabriel Andrade Rocha
