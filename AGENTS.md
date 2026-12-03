# Guia de manutenção — Itaipu Jigs

## Identidade e materiais

- Use a paleta centralizada em `css/variables.css` e siga as referências aprovadas pela marca. Mantenha a tipografia legível, os efeitos discretos e as fotografias em destaque.
- Preserve `assets/originals/` exatamente como os materiais foram fornecidos. Gere derivados web por redimensionamento, compressão e enquadramento. Use `object-fit: contain` para manter os produtos inteiros e cuide do enquadramento das fotografias de ação em cada tela.
- Não recrie nem retoque produtos, peixes, pescadores ou logomarcas com inteligência artificial. Utilize apenas os arquivos fornecidos pela marca.

## Código e dados

- Use HTML5 semântico, CSS3, JavaScript em módulos ES, JSON e `localStorage`. Separe layout, componentes, dados e comportamento conforme a estrutura atual. Mantenha o catálogo estático e sem dependências de execução.
- Atualize linhas, cores e variantes em `data/produtos.json`. Use identificadores internos estáveis e códigos comerciais em texto. Cadastre somente números de cor, códigos, combinações, disponibilidade, telefone, links e especificações oficiais. Preserve zeros à esquerda e obtenha os códigos diretamente do cadastro comercial.
- Mantenha os contatos em `js/config.js`. Deixe dados pendentes vazios ou nulos de acordo com o esquema. Bloqueie a geração comercial pelo WhatsApp quando faltar alguma informação obrigatória. Mantenha acessível o rascunho local enquanto houver pendências.

## Responsividade e acessibilidade

- Desenvolva para telas pequenas primeiro. Confira a partir de 320 px, incluindo tablets, telas largas e áreas seguras de dispositivos móveis. Verifique contraste, nomes acessíveis, alvos de toque e estados de foco.
- Preserve a operação por teclado, o retorno do foco, o fechamento de diálogos com Escape e as preferências de movimento reduzido. Use imagens com dimensões declaradas e carregamento tardio abaixo da primeira dobra.

## Verificação e versão

- Sirva o catálogo localmente por HTTP. Confira os fluxos alterados, o console, o carregamento das imagens, a grade responsiva, os diálogos e a persistência do orçamento. Quando mudar os dados comerciais, teste também a seleção de combinações e o bloqueio de envio incompleto.
- Registre mudanças em `CHANGELOG.md` e atualize o `README.md` quando mudar a estrutura, a configuração ou o cadastro. Mantenha o número de versão coerente com a entrega.

## Versionamento e sincronização

Use a branch `main` e o remoto `origin` do [repositório privado](https://github.com/kaykysoarex/catalogo-itaipujigs). O push das implementações autorizadas já está permitido. Publicação e mudanças de visibilidade exigem autorização separada.

Após cada implementação autorizada:

1. Implemente as alterações solicitadas.
2. Execute os testes necessários.
3. Valide a responsividade no mobile e no desktop.
4. Atualize o `CHANGELOG.md` e, quando aplicável, a versão do projeto.
5. Revise os arquivos modificados e confira o histórico remoto para preservar as alterações existentes.
6. Crie um commit descritivo.
7. Envie o commit ao GitHub com `git push origin main`.
8. Confirme que a `main` local e a `main` remota apontam para o mesmo commit.

Preserve o histórico local e remoto. Nunca use force push, reescreva indevidamente o histórico ou exponha credenciais. Mantenha arquivos temporários, contratos, documentos privados e o acervo bruto fora do Git. Versione as imagens e os demais recursos usados pelo catálogo.
