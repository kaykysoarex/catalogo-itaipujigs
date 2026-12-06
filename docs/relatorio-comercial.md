# Auditoria de referências comerciais

A conferência cruzou as listas do fabricante com as cores oficiais, as gramaturas e as variantes disponíveis em `data/produtos.json`. Cada referência reúne o prefixo confirmado, dois dígitos de gramatura e dois dígitos da cor. A lista integral para uso comercial contém **276 referências**, uma por linha. [Lista de referências geradas](../codigos-comerciais.txt)

## Referências conferidas

| Modelo | Prefixo informado | Gramaturas (g) | Cores identificadas | Referências válidas | Referências condicionais |
| --- | --- | --- | ---: | ---: | ---: |
| Micro Pérola | F | 6, 8, 10, 12 | 12 | 48 | 0 |
| Foguetinho | B | 8, 10, 12, 15 | 12 | 48 | 0 |
| Peninha | P | 8, 10, 12, 15 | 12 | 48 | 0 |
| Apelação Itaipu | A | 8, 10, 12, 15, 18, 20 | 12 | 72 | 0 |
| Apelação Chavantes | Z informado para Carlópolis | 8, 10, 12, 15, 18, 20 | 12 | 0 | 72 |
| Croma | S | 8, 10, 12, 15 | 5 | 20 | 0 |
| Cometinha 90 | V informado para Cometinha 80 | 14 | 12 | 0 | 12 |
| Fury | U | 7, 12, 15 | 10 | 30 | 0 |
| Vyper | T | 12, 15 | 5 | 10 | 0 |
| **Total** | | | | **276** | **84** |

As 276 referências confirmadas correspondem integralmente às listas dos prefixos F, B, P, A, S, U e T. A conferência encontrou zero referências faltantes, extras ou duplicadas nesses grupos. As listas originais têm 360 códigos únicos ao incluir as 84 referências condicionais.

## Identificações pendentes

- **Apelação Chavantes.** A combinação de gramaturas e cores coincide com as 72 referências propostas para Carlópolis. O cadastro mantém Chavantes e aguarda confirmação da associação com Carlópolis para usar o prefixo Z.
- **Cometinha 90.** As 12 combinações de 14 g coincidem com a lista proposta. O cadastro mantém Cometinha 90 e aguarda confirmação da associação com Cometinha 80 para usar o prefixo V.
- **Croma.** Três das oito cores aguardam numeração. Essas cores poderão render 12 referências quando forem cadastradas com as quatro gramaturas disponíveis.
- **Fury.** Duas das 12 cores aguardam numeração, com seis referências possíveis nas três gramaturas.
- **Vyper.** Sete das 12 cores aguardam numeração, com 14 referências possíveis nas duas gramaturas.

As seguintes cores já têm identificação oficial e aguardam apenas fotografia no catálogo. Suas combinações disponíveis integram a lista comercial.

| Modelo | Cores sem fotografia |
| --- | --- |
| Foguetinho | 25 |
| Peninha | 01, 23, 25, 28, 55 |
| Apelação Itaipu | 01, 06, 25, 36, 55 |

## WhatsApp

O endereço informado abriu no Chrome a página do WhatsApp com o nome Itaipu Jigs e a logomarca da loja. Os metadados do próprio WhatsApp identificaram o perfil como conta comercial. O link usou o número `554591290995`, com os oito dígitos após o DDD. A conferência ocorreu na página pública, sem envio de mensagem. [Página da conta comercial](https://wa.me/554591290995)

## Testes do pedido

- O teste automatizado comparou todas as 276 referências com a lista comercial e conferiu zeros à esquerda, combinações indisponíveis, colisões e dados inválidos.
- A verificação em Chrome usou larguras emuladas de 320, 390, 768, 1024, 1440 e 1920 px. Foram conferidos o modal, a atualização da referência ao mudar a gramatura, o total, a alteração e remoção de itens, a restauração de carrinhos antigos e o botão flutuante.
- O teste conferiu o texto decodificado da URL, os cinco campos separados por `|`, a cópia e a alternativa para navegadores que bloqueiam a área de transferência. Um pedido com as 276 referências foi gerado por inteiro. A abertura a partir do carrinho foi simulada e preservou os itens salvos.
- A página pública do WhatsApp foi aberta de fato para verificar a conta. Os demais testes de navegador ocorreram por emulação, sem aparelhos físicos ou envio de pedidos.
