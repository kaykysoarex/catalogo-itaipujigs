# Auditoria de referências comerciais

A conferência da v0.0.28 cruzou as listas do fabricante com as cores oficiais, as gramaturas e as variantes disponíveis em `data/produtos.json`. Cada referência reúne o prefixo confirmado, dois dígitos de gramatura e dois dígitos da cor. A lista comercial contém **288 referências**, uma por linha. [Lista de referências geradas](../codigos-comerciais.txt)

## Referências conferidas

| Modelo | Prefixo informado | Gramaturas (g) | Cores identificadas | Referências válidas | Referências condicionais |
| --- | --- | --- | ---: | ---: | ---: |
| Micro Pérola | F | 6, 8, 10, 12 | 12 | 48 | 0 |
| Foguetinho | B | 8, 10, 12, 15 | 12 | 48 | 0 |
| Peninha | P | 8, 10, 12, 15 | 12 | 48 | 0 |
| Apelação Itaipu | A | 8, 10, 12, 15, 18, 20 | 12 | 72 | 0 |
| Apelação Chavantes | Z informado para Carlópolis | 8, 10, 12, 15, 18, 20 | 12 | 0 | 72 |
| Croma | S | 8, 10, 12, 15 | 5 | 20 | 0 |
| Cometinha 90 | V | 14 | 12 | 12 | 0 |
| Fury | U | 7, 12, 15 | 10 | 30 | 0 |
| Vyper | T | 12, 15 | 5 | 10 | 0 |
| **Total** | | | | **288** | **72** |

As 288 referências confirmadas correspondem às listas dos prefixos F, B, P, A, S, V, U e T. A auditoria encontrou zero referências faltantes, extras ou duplicadas. As 12 referências V são a única adição ao manifesto da v0.0.27.

## Identificações pendentes

- **Apelação Chavantes.** O cadastro, a documentação e o histórico do projeto identificam a versão como Chavantes. As gramaturas e cores coincidem com as 72 combinações propostas para Carlópolis, mas a correspondência entre os nomes segue sem confirmação. O prefixo Z foi confirmado para Carlópolis e continua pendente para a versão cadastrada.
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

- O teste automatizado comparou as 288 referências com a lista comercial, conferiu as 12 referências V e verificou zeros à esquerda, combinações indisponíveis, colisões e dados inválidos.
- A verificação em Chrome usou larguras emuladas de 320, 390, 768, 1024, 1440 e 1920 px. Foram conferidos o modal, a atualização da referência ao mudar a gramatura, o total, a alteração e remoção de itens, a restauração de carrinhos antigos e o botão flutuante.
- O teste conferiu o texto decodificado da URL e os cinco campos separados por `|` em um pedido com Cometinha 90 e Apelação Itaipu. Um pedido com as 288 referências foi gerado por inteiro. A abertura a partir do carrinho foi simulada e preservou os itens salvos.
- A página pública do WhatsApp foi aberta de fato para verificar a conta. Os demais testes de navegador ocorreram por emulação, sem aparelhos físicos ou envio de pedidos.
