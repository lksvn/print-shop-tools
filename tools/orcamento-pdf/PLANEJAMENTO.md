# Orçamento de PDF

## Objetivo

O atendente solta o PDF do cliente e, em segundos, vê:
- em que folha cada página se enquadra;
- os problemas que costumam dar errado na impressão;
- o valor pela tabela de preços.

Sai com uma mensagem de orçamento pronta para copiar ou mandar no WhatsApp.

## Status

Protótipo pronto (2026-11-22). Algumas regras são provisórias até a rodada 2 do especialista (girar a arte, sangria, margem) e estão marcadas nas Notas técnicas.

## Features (v1)

- [x] **Enquadramento na folha**: a página entra na menor folha da tabela em que cabe (medida linear). Exemplo: 20×20 cm → A4; 23×23 cm → A3. As folhas são cadastradas na tabela (A6 a A3 vêm de exemplo, e dá para incluir outras). Maior que a maior folha cadastrada → "Fora da tabela: orçar à parte", sem preço. Provisório: a arte pode girar (23×5 cm → A4), até a rodada 2, pergunta 1.
- [x] **Papel**: o atendente escolhe o papel. A lista de papéis é editável: os que o especialista citou são exemplos e já vêm cadastrados. O preço vem da tabela papel × folha. Um papel pode existir só em algumas folhas (ex.: adesivo com recorte só em A3).
- [x] **Cálculo**: preço (papel, folha) × páginas × cópias.
- [x] **Avisos de produção** por página:
  - imagem abaixo de 300 DPI, no tamanho original: aviso "conferir" (a pessoa decide);
  - texto menor que 10 pt (o tamanho 10 do Word);
  - conteúdo dentro da margem de segurança (perto demais da borda);
  - falta de sangria;
  - fonte não incorporada no PDF.
- [ ] **Cor** (ficou para depois): só informativo (CMYK / RGB / cinza), sem alerta. As máquinas digitais convertem para CMYK sozinhas.
- [x] **Mensagem** de orçamento com o modelo dos Cadastros, botão Copiar, Enviar pelo WhatsApp (wa.me) e Gerar Pix do total (abre o Pix numa modal, sem perder o PDF aberto). A mensagem pode ser editada na hora (`MensagemEditavel` do `@pst/ui`): depois de editada, para de seguir os itens até "Refazer pelo modelo". Seletor de prazo (prazos dos Cadastros, começa no padrão) que muda o `{prazo}` da mensagem.
- [x] **Tabela de preços**: lida dos Cadastros (`@pst/dados`). Aqui só aparece o link "editar nos Cadastros".

## Futuras features

- Acabamentos além do recorte (laminação, dobra…), se o especialista pedir.
- Mídias que não são folha (banner, lona…), se precisarem de outra regra de preço (ex.: por m²).
- Aceitar Word/PPT: por enquanto, não. O especialista prefere PDF porque, em outros formatos, a fonte pode ser trocada sem ninguém perceber.
- Chatbot no WhatsApp (fase 2): o cliente manda o PDF e recebe o orçamento automático. Exige servidor, a API oficial da Meta (Cloud API) e um número dedicado. A leitura do PDF (`lerPdf.ts` + `analise.ts`) não usa o navegador, então o servidor reaproveita esses arquivos.
  - Responder dentro de 24h depois da mensagem do cliente não tem custo. Mensagens iniciadas pela gráfica são pagas.
  - Não usar bibliotecas não oficiais (whatsapp-web.js, Baileys): o número pode ser banido.
- Servidor e tabela compartilhada entre vários computadores.

## Perguntas para o especialista

### Rodada 1 (enviada 2026-11-14, respondida 2026-11-16)

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Medida: página inteira ou só o tamanho final? | Medida linear. Se cabe na A4, é A4 (20×20 cm → A4). Se passa, é A3 (23×23 cm e 23×5 cm → A3). |
| 2 | Tamanho fora do padrão? | Enquadra em folhas até A3. Acima disso, já é outra mídia. |
| 3 | RGB impede? Pantone? | As máquinas digitais convertem para CMYK sozinhas. Pantone: sem resposta. |
| 4 | 150/300 DPI servem para tudo? | Tamanho original e 300 DPI, mas uma pessoa consegue avaliar. |
| 5 | Papéis e acabamentos? | Couchê 240g, sulfite color 90g, sulfite 75g P/B, couchê adesivo 150g, couchê adesivo A3 com recorte. |
| 6 | O que mais conferir? | Troca de fonte é difícil de perceber, por isso pedir PDF (não Word/PPT). Sangria e margem de segurança são sempre problema. Fonte mínima 10 (medida do Word). |
| 7 | Exemplo de mensagem de orçamento | Pendente: ele vai mandar depois. Até lá, a v1 usa um modelo editável. |

### Rodada 2 (a enviar)

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Uma arte de 23×5 cm cabe **deitada** na A4 (que tem 29,7 cm de comprimento). Mesmo assim é A3, ou pode girar na folha? | |
| 2 | Sangria: quantos mm? Um arquivo A4 com sangria (21,6×30,3 cm) continua sendo A4? | |
| 3 | Margem de segurança: a quantos mm da borda o texto pode chegar? | |
| 4 | Preços: o valor de cada papel em cada folha. Muda com a quantidade? Frente e verso muda? | |
| 5 | Sulfite 75g P/B: se o arquivo for colorido e o cliente escolher esse papel, sai em preto e branco? A ferramenta deve avisar? | |
| 6 | Pantone (cor especial) já apareceu? Como vocês tratam? | |

## Teste com um pedido real (2026-12-07)

**Contexto (do usuário):** é um cliente "1 em 1000", que manda tudo bem especificado. A maioria manda as coisas "de qualquer jeito". Por isso, os itens abaixo ficam como **prioridade baixa**: não vale moldar a ferramenta para o pedido raro. Prioridade fica com o que ajuda o cliente comum (arquivo sem sangria, Word/PPT, imagem pequena, medida errada) e com o que serve a qualquer pedido (ex.: "aprovar até quando").

Pedido de papelaria de casamento: 7 PDFs (8 tipos de peça), 8 facas em SVG e uma planilha com material, gramatura, acabamento, medida final e quantidade de cada peça. Os arquivos ficam só no computador do desenvolvedor, fora do git (`.git/info/exclude`). Servem de teste de estresse: ao mexer na leitura de PDF, rodar de novo e comparar com a lista abaixo.

O que a ferramenta acertou:
- Sem imagens de baixa resolução (as artes são vetoriais).
- A placa de boas-vindas foi apontada como "maior que todas as folhas: orçar à parte".

O que errou ou não cobre:
1. **Marcas de corte**: as páginas têm 12 mm a mais de cada lado (3 mm de sangria + marcas de corte + uma linha de texto com o nome da peça). O PDF não informa o corte (sem TrimBox). Por isso:
   - o porta-copos de 10×10 cm foi enquadrado em A5, mas a peça cabe em A6;
   - todas as páginas acusaram "texto com 6,2 pt" e "texto a 4 mm do corte". Esse texto é a legenda fora da área de corte, então os avisos são falsos.
2. **Vários arquivos de uma vez**: o pedido vem numa pasta, e a ferramenta lê um PDF por vez.
3. **Peças diferentes no mesmo PDF**: QR da gravata e do sapatinho num arquivo, mesas 1 a 15 e mesa dos noivos em 32 páginas (frente e verso). O orçamento conta páginas × cópias, e não "15 de cada".
4. **Papel e acabamento por peça**: couchê 300 g e 350 g, offset 120 g, vinil, PVC 5 mm; laminação, recorte especial (faca), furo, vinco, meio corte. Hoje o papel é um só para o PDF inteiro, e acabamento não existe.
5. **Medida divergente**: o arquivo da placa tem 60×90 cm, e a mensagem pede 80×120 cm "a confirmar". Vale um aviso quando o nome do arquivo ou o pedido não bate com a página.

Ideias que saíram do teste:
- Ler a medida final do nome do arquivo ("110x265 mm") ou digitar a medida final, e medir/avisar só dentro dela.
- Conta ao contrário do prazo: "para entregar no sábado, 12/12, aprovar até…" (a cliente perguntou isso).
- Responder "RGB" com a resposta 3: as máquinas convertem sozinhas.

## Perguntas para o especialista (rodada 3, do pedido real)

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Cliente que manda pasta com vários PDFs e planilha: vocês orçam peça por peça na planilha, ou pelo arquivo? | |
| 2 | Couchê 300 g e 350 g, offset 120 g, vinil e PVC: vocês têm? Qual o preço (por folha, por m²)? | |
| 3 | Laminação, recorte com faca, furo, vinco, meio corte: preço por peça, por folha ou por serviço? Quanto aumentam o prazo? | |
| 4 | Placa de PVC 80×120 cm: vocês fazem ou terceirizam? Preço por m²? | |
| 5 | Faca em SVG: dá para usar direto na máquina de recorte? | |

## Decisões

| Data | Decisão | Motivo |
|---|---|---|
| 2026-11-14 | React + Vite + Tailwind + componentes no estilo shadcn, dentro do projeto print-shop-tools | Facilita a criação de novas ferramentas |
| 2026-11-14 | Dados só no navegador (localStorage), com exportar/importar | Protótipo, um computador só |
| 2026-11-14 | WhatsApp por link wa.me na v1, chatbot só depois | O chatbot exige servidor e conta Meta |
| 2026-11-16 | Folhas e papéis em listas editáveis; os tamanhos e papéis citados pelo especialista são exemplos, não limites. Página maior que a maior folha cadastrada: "orçar à parte" | Respostas 2 e 5 (exemplos) |
| 2026-11-16 | Preço = tabela papel × folha × páginas × cópias (substitui "faixa × páginas × cópias") | Resposta 5 do especialista |
| 2026-11-16 | DPI: um limite só (300, editável), como aviso "conferir" e não como bloqueio | Resposta 4: uma pessoa avalia |
| 2026-11-16 | Cor só informativa, sem alerta | Resposta 3: as máquinas convertem para CMYK |
| 2026-11-16 | Sangria, margem, fonte < 10 pt e fonte não incorporada entram na v1 | Resposta 6: "sempre problema" |

## Notas técnicas

- `src/analise.ts`: regras sem pdf.js (enquadramento, avisos, itens do orçamento). Testes em `analise.test.ts`. Preço, total e texto dos itens vêm do `@pst/dados` (`calcularOrcamento`, `textoDosItens`), os mesmos do Orçamento rápido.
- `src/lerPdf.ts`: lê o PDF no navegador com pdfjs-dist (o arquivo não sai do computador). Mede por página:
  - tamanho (CropBox, já com a rotação da página);
  - pior DPI das imagens: pixels ÷ tamanho desenhado, acompanhando a matriz de transformação (`save`/`restore`/`transform` e Form XObjects);
  - menor texto (pt) e texto mais perto da borda, por `getTextContent`;
  - fontes não incorporadas (`missingFile` do pdf.js, com `fontExtraProperties` para mostrar o nome real);
  - arte até a borda: desenha a página pequena num canvas e procura algo não branco na faixa de 1 mm da borda.
- Enquadramento: a página pode ter a sangria em volta (A4 + 3 mm de cada lado continua A4, marcado "com sangria"). Folga de 1 mm para arredondamento dos programas de design.
- Margem de segurança: medida pela posição dos textos (não pelos desenhos). Com sangria no arquivo, conta a partir do corte.
- `shortcut:` a arte pode girar na folha (23×5 cm → A4). Trocar em `enquadrar()` se a rodada 2 disser que não.
- `shortcut:` imagens agrupadas pelo pdf.js (`paintImageXObjectRepeat`, grupos inline) não entram no DPI. São raras em arquivos de cliente.
- `shortcut:` texto girado pode medir a distância até a borda errada.
- O desenho da página (arte até a borda) só funciona no navegador. Para o chatbot (fase 2) vai precisar de outra forma; o resto não depende do navegador.
- Cor (CMYK/RGB) ficou fora do protótipo: é só informativa e exigiria uma segunda biblioteca (pdf-lib).
- O worker do pdf.js pesa ~1,2 MB, mas só é baixado quando o atendente abre esta ferramenta.
- Exportar/importar: não precisa (tabela e limites vêm dos Cadastros; o PDF não é guardado).
