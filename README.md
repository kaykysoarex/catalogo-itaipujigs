# Itaipu Jigs — Catálogo Digital

**v0.0.30 — Avisos de atualização das fotografias**

Catálogo comercial da Itaipu Jigs para lojistas de pesca esportiva. A Croma tem oito cores oficiais, e as outras linhas têm 12 cores cada. O cliente seleciona cor, quantidade e configuração, e pode finalizar pelo WhatsApp quando todos os itens têm referência comercial confirmada. Cores comercialmente disponíveis que aguardam fotografia exibem “Foto em breve”.

O site usa HTML5, CSS3, JavaScript em módulos ES e JSON. O navegador armazena o rascunho no `localStorage` da origem atual. Não há etapas de instalação ou compilação, servidor de aplicação, integração direta com Excel ou cálculo de preços.

O botão flutuante “Meu carrinho” exibe o mesmo total do cabeçalho quando há itens. Adições, alterações e remoções são salvas automaticamente na chave `itaipu-jigs:quote:v1`. Ao reabrir o catálogo, o carrinho recalcula as referências dos registros antigos, soma quantidades da mesma combinação e indica configurações que precisam de revisão. O rascunho continua salvo ao abrir o WhatsApp. “Limpar carrinho” solicita confirmação.

## Abrir localmente

Com o Python 3 instalado, abra um terminal na pasta do `index.html` e inicie o servidor HTTP.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Use o endereço HTTP para que o navegador carregue os módulos JavaScript e o JSON. O rascunho permanece associado a esse endereço e porta. No Windows, `py -3` pode substituir `python`. Use `Ctrl+C` no terminal para encerrar o servidor. [Abrir catálogo local](http://127.0.0.1:8000/)

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `index.html` | Cabeçalho, capa, diferenciais, pontos de montagem do catálogo e rodapé |
| `css/` | Variáveis da marca em `variables.css`, estilos de base, layout, componentes e regras responsivas |
| `css/hero.css` | Layout da abertura e faixa de diferenciais |
| `js/` | Inicialização, catálogo, modal, lista de orçamento, armazenamento, WhatsApp e configuração |
| `data/produtos.json` | Linhas, especificações gerais, cores, disponibilidade e combinações comerciais |
| `codigos-comerciais.txt` | Referências confirmadas, uma por linha |
| `docs/relatorio-comercial.md` | Conferência das referências, combinações e pendências |
| `assets/originals/` | Acervo bruto local, preservado integralmente e fora do Git |
| `assets/logos/`, `assets/hero/`, `assets/banners/` | Logotipos, capa e fotografias de encerramento otimizadas para a web |
| `assets/produtos/` | Fotografias web organizadas por linha de isca |

Os ícones da interface são SVGs incorporados ao HTML e aos módulos que os utilizam.

Os banners compartilham a mesma ficha técnica, renderizada a partir do cadastro de cada linha. As linhas com `specs.byWeight` exibem grupos por gramatura.

A Croma aparece entre Apelação e Cometinha 90. Cada uma das oito cores oficiais aceita 8, 10, 12 e 15 g com anzol 5/0. As cores 06, 08 e 22 já podem ser incluídas no pedido e aguardam fotografia.

## Cadastrar linhas e cores

1. Salve os arquivos fornecidos em `assets/originals/`. Coloque os arquivos web nas pastas de logotipos, banners e produtos que correspondem à linha. Cada objeto de imagem tem `src` com caminho relativo à raiz do site, `width` e `height` com dimensões reais em pixels e `alt` com texto alternativo descritivo.
2. Abra `data/produtos.json` e adicione ou atualize o objeto da linha na lista `lines`. Use um `id` estável e exclusivo com letras minúsculas sem acento, números e hífens. Mantenha `status` como `pending` até ter `name`, `specs.weights`, `specs.hooks` e `colors`. Cadastre `logo` quando receber a logomarca oficial, `materialBadge` quando houver selo oficial do material e `showcase` quando houver fotografia oficial de encerramento. Enquanto estiver pendente, a linha aparece em “Nossas linhas” com “Em breve” e sua logomarca, quando cadastrada. Ao definir `available`, a linha ganha uma seção vertical na ordem do JSON e um link `#linha-<id>`. O orçamento é compartilhado entre as linhas.
3. Em `colors`, cadastre um `id` exclusivo na linha, o `label`, a `image`, o indicador booleano `available` e a lista `variants`. Para a grade, adicione `thumbnail` como imagem opcional de menor resolução. Grave a numeração oficial em `officialNumber` como texto, preservando os zeros à esquerda. Ela será exibida como `Cor NN`. Se o número estiver pendente, use `officialNumber: null` e o catálogo exibirá o `label`. A ordem do JSON controla a apresentação. Use `image: null` e omita `thumbnail` enquanto faltar a foto original. Uma cor sem foto aparece na grade e no contador quando está disponível ou tem um texto cadastrado em `photoPlaceholder`. Para exibir uma cor pendente de identificação, use `available: false` e `variants: []` com um `photoPlaceholder`. O botão de adicionar fica desativado.
4. Preserve os identificadores internos ao corrigir rótulos ou fotografias, pois os rascunhos locais referenciam esses identificadores. Confira o catálogo e cada modal após a edição.

Micro Pérola usa 6, 8, 10 e 12 g, anzol MICRO 5/0 e comprimento aproximado de 9 cm. Foguetinho usa 8, 10, 12 e 15 g, anzol 5/0, comprimento aproximado de 9 cm e material sintético. Peninha usa 8, 10, 12 e 15 g, anzol 5/0, comprimento aproximado de 10 cm e Bucktail natural. O banner e os detalhes de cada cor exibem `specs.lengthCm` e `specs.material` quando cadastrados. A Cor 25 do Foguetinho e as cores 01, 23, 25, 28 e 55 da Peninha exibem “Foto em breve” e podem ser adicionadas ao orçamento.

## Atualizar fotografias

As fotos da Peninha nas cores 02, 05, 06, 24, 26, 31 e 36 são temporárias. Os PNGs recebidos ficam em `assets/originals/peninha/temporarias/`. Para substituí-los pelas fotos definitivas, gere as imagens web em `assets/produtos/peninha/` seguindo os nomes `cor-NN.webp` e `cor-NN-thumb.webp` e atualize `image` e `thumbnail` no cadastro de cada cor.

Use `image: null` enquanto a cor estiver sem fotografia. Se houver uma foto provisória, use `image.temporary: true` para mantê-la identificada no modal. Em ambos os casos, o card exibe “Foto em breve” e indica se existe uma configuração válida para pedido. Ao cadastrar a foto oficial, retire `temporary` do objeto atualizado.

O indicador da capa e o aviso antes de “Nossas linhas” aparecem enquanto uma cor exibida ou uma de suas versões estiver sem foto oficial. O catálogo calcula o estado a partir do JSON. Fechar o aviso o mantém oculto durante a sessão da aba.

## Especificações por linha

A Apelação oferece as versões Chavantes (Z) e Itaipu (A) com as mesmas opções cadastradas para a linha. São 8, 10, 12, 15, 18 e 20 g, anzol 5/0, garateias Nº 6 e 1/0, comprimento aproximado de 10 cm e material sintético. As fotos identificam a cor. As cores 01, 06, 25, 36 e 55 exibem “Foto em breve” e podem ser incluídas no orçamento.

Cadastre versões em `line.versions`, cada uma com `id` estável e `name` para exibição. Garateias específicas podem ser registradas em `version.trebleHooks` usando opções de `specs.trebleHooks`. Em `color.versionOverrides`, uma entrada com `versionId` pode substituir `variants` ou `image` e `thumbnail` daquela cor na versão indicada. O catálogo usa os dados gerais da cor quando a entrada correspondente estiver ausente. A versão integra a identificação dos itens salvos na mesma chave de armazenamento.

A Cometinha 90 tem uma gramatura de 14 g, preenchida automaticamente, e comprimento aproximado de 9 cm. A garateia Nº 2 — 3X é cadastrada em `specs.trebleHooks` e a colher Nº 2 em `specs.blade`. Use `specs.hooks: []` e `hook: null` nas variantes desse modelo. O cabeçalho e o atalho compartilham a logo com transparência em `assets/logos/cometinha-90-oficial.png`.

A Fury usa `specs.byWeight` para vincular `trebleHook` e `lengthCm` a cada gramatura cadastrada em `specs.weights`. O cadastro associa 7 g à garateia Nº 8 — 3X e 4 cm, 12 g à garateia Nº 8 — 3X e 5 cm, e 15 g à garateia Nº 6 — 3X e 6 cm. A logo oficial aparece no cabeçalho e no atalho em “Nossas linhas”. Das 12 cores oficiais, 23, 30 e 35 aguardam fotografia.

O banner panorâmico da Fury está em `showcase` e usa o mesmo componente de rodapé fotográfico do Micro Pérola.

A Vyper tem 12 cores oficiais, com fotos das cores 01, 04, 07 e 28. As demais exibem “Foto em breve” e aceitam pedidos. Em `specs.byWeight`, associe 12 g à garateia N8 3x e à colher N2, e 15 g à garateia N6 3x e à colher N3. As miniaturas de 560 × 420 px enquadram a isca inteira. As imagens de detalhe e ampliação usam as fotos completas.

## Cadastrar combinações e referências comerciais

Preencha `variants` com as combinações cadastradas de `weight`, `hook` e `available`. `weight` indica a gramatura, `hook` aceita `null` quando o modelo dispensa a seleção de anzol, e `available` indica se a combinação está disponível. Registre o prefixo confirmado como `commercialPrefix` na linha ou na própria versão de uma linha com `versions`. A referência é derivada ao consultar a configuração, com dois dígitos de gramatura e dois de cor. A Micro Pérola de 8 g na Cor 01 gera `F0801`. O campo histórico `commercialCode` pode ficar `null`. Se preenchido, precisa coincidir com a referência calculada. Uma colisão bloqueia todas as combinações que compartilham a referência.

As referências aparecem no modal e no carrinho. A versão atual tem 392 referências confirmadas, incluindo 72 da Apelação Chavantes com prefixo Z e 72 da Apelação Itaipu com prefixo A. Ao reabrir o carrinho, as antigas combinações da Cor 25 da Fury e da Vyper ficam fora do pedido. As fotografias dessas duas cores permanecem no acervo para conferência. [Relatório comercial](docs/relatorio-comercial.md)

## Finalizar pelo WhatsApp

“Enviar pedido pelo WhatsApp” abre a conversa com a mensagem preenchida. O cliente confirma o envio no WhatsApp. “Copiar pedido” disponibiliza a mesma mensagem, inclusive em pedidos longos. As duas opções exigem que cada item tenha uma configuração disponível e uma referência confirmada.

Cada produto ocupa uma linha no formato `10 | F0801 | Micro Pérola | 8g | Cor 01`. Para separar no Excel, selecione apenas as linhas dos itens e use `|` como delimitador. As duas primeiras colunas são quantidade e referência. O título, os divisores e o total são reservados à mensagem.

## Configurar canais e capa

- O número do WhatsApp fica em `whatsappNumber` no arquivo `js/config.js`, com código do país e DDD. Ao trocar o telefone, defina `whatsappVerified` como `false` até conferir no navegador a identidade da conta. Use URLs HTTPS completas em `instagramUrl` e `facebookUrl`. A capa oficial identifica o perfil `@itaipujigs` junto aos ícones das redes sociais.
- A capa usa a fotografia fornecida pela Itaipu Jigs com o título e a borda gráfica da capa do catálogo. A fotografia avulsa do tucunaré com a isca Micro Pérola encerra a seção de produtos da linha. Ao atualizar as fotografias, ajuste a descrição, as dimensões e o enquadramento conforme os originais.

## Preparar publicação na Vercel

1. Depois de autorizada a publicação, aponte **Root Directory** para a pasta que contém `index.html`, `css/`, `js/`, `data/` e `assets/`. Escolha **Other** como **Framework Preset**.
2. Ative a opção **Override** em **Build Command** e deixe o campo vazio. A pasta de saída é a raiz do projeto (`.`). O catálogo roda com os arquivos estáticos dessa pasta. Consulte as [instruções de compilação da Vercel](https://vercel.com/docs/builds/configure-a-build#skip-build-step).
3. Mantenha o acervo bruto em `assets/originals/` na cópia de trabalho local. O Git acompanha os recursos usados pelo site. Antes da publicação pública, atualize `og:image` com a URL HTTPS absoluta da imagem aprovada e defina `og:url` e a URL canônica com o endereço definitivo.
4. Confirme em uma prévia autorizada o carregamento dos arquivos e o comportamento da lista. Para validar a integração, confira a mensagem gerada e as referências com uma configuração oficial completa.

## Roteiro de verificação

- Execute `node --test` para conferir o manifesto comercial, a validação do carrinho, a persistência dos itens antigos e o texto e a codificação dos pedidos.
- Confira as larguras de 320, 375, 390, 430, 768, 1024, 1280, 1440 e 1920 px. Revise o enquadramento, as áreas de toque, a navegação, o painel e a ausência de rolagem horizontal.
- Abra cada cor, amplie a imagem e verifique teclado, Escape e retorno de foco. Confira o console e o carregamento do JSON e das fotos.
- Salve a mesma cor duas vezes, edite a quantidade, recarregue a página, feche e reabra o navegador e remova um item. Cancele e confirme a limpeza em tentativas separadas. Com uma configuração isolada de teste, confira a abertura do WhatsApp e a lista ao voltar ao catálogo.
- Compare os originais com os arquivos recebidos sempre que atualizar acervo ou imagens otimizadas.
