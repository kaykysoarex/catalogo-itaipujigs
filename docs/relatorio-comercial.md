# Auditoria de referências comerciais

A conferência da v0.0.29 cruzou as listas do fabricante com as cores oficiais, as gramaturas e as variantes disponíveis em `data/produtos.json`. Cada referência reúne o prefixo confirmado, dois dígitos de gramatura e dois dígitos da cor. A lista comercial contém **392 referências únicas**, uma por linha. [Lista de referências geradas](../codigos-comerciais.txt)

## Referências conferidas

| Modelo | Prefixo | Gramaturas (g) | Cores identificadas | Referências válidas |
| --- | --- | --- | ---: | ---: |
| Micro Pérola | F | 6, 8, 10, 12 | 12 | 48 |
| Foguetinho | B | 8, 10, 12, 15 | 12 | 48 |
| Peninha | P | 8, 10, 12, 15 | 12 | 48 |
| Apelação Itaipu | A | 8, 10, 12, 15, 18, 20 | 12 | 72 |
| Apelação Chavantes | Z | 8, 10, 12, 15, 18, 20 | 12 | 72 |
| Croma | S | 8, 10, 12, 15 | 8 | 32 |
| Cometinha 90 | V | 14 | 12 | 12 |
| Fury | U | 7, 12, 15 | 12 | 36 |
| Vyper | T | 12, 15 | 12 | 24 |
| **Total** | | | | **392** |

Os códigos dos grupos F, B, P, A e V coincidem com os da versão anterior. O cadastro passou a gerar 72 referências Z para Chavantes e incorporou as listas oficiais de S, U e T. A conferência encontrou zero referências faltantes, extras ou duplicadas. Foram incluídas 109 referências e retiradas cinco.

## Fotografias pendentes

Os 25 cards abaixo exibem “Foto em breve” e aceitam pedidos com as gramaturas oficiais.

| Modelo | Cores sem fotografia |
| --- | --- |
| Foguetinho | 25 |
| Peninha | 01, 23, 25, 28, 55 |
| Apelação (Chavantes e Itaipu compartilham os cards) | 01, 06, 25, 36, 55 |
| Croma | 06, 08, 22 |
| Fury | 23, 30, 35 |
| Vyper | 02, 06, 10, 23, 29, 30, 35, 60 |

A Peninha também usa fotos temporárias nas cores 02, 05, 06, 24, 26, 31 e 36. As antigas fotos da Cor 25 da Fury e da Vyper permanecem no acervo, aguardando confirmação de sua associação com uma cor oficial. Nenhum desses arquivos foi associado a outro card.

## Carrinhos anteriores

O catálogo usa o identificador da cor e a configuração salva para recalcular a referência. Rascunhos da Apelação Chavantes recebem o prefixo Z na reabertura. Se um carrinho contiver a antiga Cor 25 da Fury ou da Vyper, o catálogo exclui essas seleções da lista restaurada e preserva as demais quantidades. As referências retiradas são `U0725`, `U1225`, `U1525`, `T1225` e `T1525`.

## WhatsApp

O endereço informado abriu no Chrome a página do WhatsApp com o nome Itaipu Jigs e a logomarca da loja. Os metadados do próprio WhatsApp identificaram o perfil como conta comercial. O link usou o número `554591290995`, com os oito dígitos após o DDD. A conferência ocorreu na página pública, sem envio de mensagem. [Página da conta comercial](https://wa.me/554591290995)

## Testes do pedido

- Os testes automatizados compararam as 392 referências com a lista comercial, verificaram zeros à esquerda, colisões e dados inválidos, e conferiram a restauração de carrinhos com a antiga Cor 25 e a versão Chavantes.
- A verificação em Chrome usou larguras emuladas de 320, 390, 768, 1024, 1440 e 1920 px. As 392 combinações foram conferidas nos modais em 390 e 1440 px e adicionadas pelo formulário em desktop. Os testes também conferiram a troca de gramatura na Peninha, o total, a alteração e remoção de itens, a restauração de carrinhos antigos e o botão flutuante.
- O teste conferiu o texto decodificado da URL e os cinco campos separados por `|` no pedido de exemplo com Croma, Vyper, Fury e Apelação Chavantes. Um pedido com as 392 referências foi gerado por inteiro. A abertura a partir do carrinho foi simulada e preservou os itens salvos.
- A página pública do WhatsApp foi aberta de fato para verificar a conta. Os demais testes de navegador ocorreram por emulação, sem aparelhos físicos ou envio de pedidos.
