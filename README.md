# Escalas e repertório do ministério de música

Página que mostra as escalas e as músicas de missas, ensaios e eventos. Não tem login nem servidor:
você edita uma planilha Google e a página lê a aba `Agenda`.

## No dia a dia

Cada linha da aba `Agenda` é um evento. A mudança aparece na página em alguns minutos.

| Coluna | Como preencher |
|---|---|
| Data | `dd/mm/aaaa`. Linha sem data válida não aparece; a página avisa qual é. |
| Hora | `19:00` |
| Tipo | Missa, Ensaio ou Evento |
| Rascunho | `Sim` esconde o evento da página. Deixe vazio para mostrar. |
| Base masculina, Violão, Solo do Salmo... | Primeiro nome. Mais de uma pessoa: separe com vírgula. |
| Entrada, Vela, Comunhão... | Nome da música. A lista é só sugestão: pode digitar outra. |
| Outras músicas | Uma por linha (Ctrl+Enter quebra a linha). Boa para ensaios. |

- Coluna vazia não aparece na página.
- Escreva o nome da pessoa sempre igual: "Ana" e "Aninha" viram duas pessoas no filtro.
- Para um momento novo (Aspersão, Sequência...), insira uma coluna com esse nome. Não precisa mexer no código.
- Não mude o nome da coluna `Data` nem o das colunas da equipe. Para uma função nova, crie a coluna
  e acrescente o mesmo nome em `equipe`, no `config.js`; sem isso ela aparece entre as músicas.
- Para sugerir mais músicas, acrescente linhas no fim da aba `Cantos`.

## Cifras e letras

Cada música da escala mostra os botões que tiver:

- **Cifra**: aparece quando a música está na biblioteca (`cifras.js`, só acordes). Dá para mudar o tom.
- **Letra**: abre o link da coluna `Letra` da aba `Cantos`. Sem link, vira **Buscar letra**, uma busca no Google.

A página aceita variações como "Sois o caminho (Kyrios)" ou "Renova o mundo (40 anos)". Na dúvida entre duas
músicas, não mostra a cifra. Para ensinar outro nome, use a coluna `Também chamada` da aba `Cantos`
(mais de um: separe com ponto e vírgula).

As colunas `Também chamada` e `Letra` só valem depois de publicar a aba `Cantos` como CSV e colar o link em
`cantos`, no `config.js`. As letras não ficam no site porque têm direitos autorais.

Para atualizar as cifras depois de mudar a biblioteca:

```
node ferramentas/gerar-cifras.js caminho/para/cancoes.md
```

As chaves **Cifras** e **Letras**, no topo, mostram esses botões. Começam desligadas, e cada aparelho lembra a escolha.

## Calendário

O calendário marca com uma bolinha os dias com evento e segue os filtros de nome e tipo. Tocar no dia abre
o evento. Se houver mais de um no dia, abre o primeiro.

## Cores

O esquema em uso fica em `cores`, no `config.js`. Para trocar, escreva outro nome: `vinho`, `noite`, `mata`,
`petroleo`, `roxo`, `grafite`, `claro` ou `ceu`. Todos estão no `cores.css` e têm versão clara e escura, que segue
o aparelho de cada pessoa.

## O que é público

**Qualquer pessoa com o link consegue ler tudo o que está na aba `Agenda`, inclusive os rascunhos.**
Use só o primeiro nome e não escreva telefone, sobrenome nem recado particular nela.
A página pede aos buscadores para não aparecer nas pesquisas, mas isso não é uma senha.

Este repositório também é público: aqui fica só o código, nunca nomes ou escalas.

## Configurar do zero

1. No Google Drive, envie o `planilha-modelo.xlsx` e abra com o Planilhas Google.
2. Em **Arquivo → Configurações**, confira: local **Brasil**, fuso **Brasília**.
   Com outro local, 05/01 pode virar 1º de maio.
3. Em **Arquivo → Compartilhar → Publicar na web**, escolha a aba **Agenda** (não "Documento inteiro") e
   o formato **Valores separados por vírgula (.csv)**. Publique e copie o link.
4. Cole o link em `csv`, no arquivo `config.js`.
5. No GitHub, em **Settings → Pages**, publique a partir da branch `main`, pasta raiz.

Para outra pessoa editar, compartilhe a planilha com ela como **Editor**, do jeito normal.
Publicar na web não dá permissão de edição a ninguém.

## Mudar o código

São HTML, CSS e JavaScript puros, sem nada para instalar.

```
python3 -m http.server 8000     # abre em http://localhost:8000
node --test testes/*.test.js    # testes da leitura da planilha
```

- `cores.css`: esquemas de cores
- `config.js`: título, cores, link da planilha e funções da equipe
- `dados.js`: lê o CSV e separa evento, equipe e músicas
- `cantos.js`: acha a música pelo nome e muda o tom
- `cifras.js`: cifras, gerado pela ferramenta acima
- `app.js`: monta a tela
- `sw.js`: guarda uma cópia para abrir sem internet
