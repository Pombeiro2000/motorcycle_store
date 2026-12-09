# Relatório final de Laboratórios de Informática

## Compilar

Requer MiKTeX ou TeX Live (com `biber`). No VS Code, a extensão LaTeX Workshop compila ao guardar.

    latexmk -pdf relatorio.tex

## Estrutura

- `relatorio.tex`: documento principal
- `preambulo.tex`: formatação APA 7
- `capitulos/`: um ficheiro por capítulo (menos conflitos entre autores)
- `figuras/`: capturas de ecrã, logótipo e chave dicotómica
- `referencias.bib`: referências bibliográficas

## Regras de trabalho

- Fazer `git pull` antes de editar e `git push` quando terminar.
- O que está a amarelo no PDF (`\preencher{...}` e `\curto{...}`) tem de ser preenchido antes da entrega.
- O código do projeto está no ramo `classificador-motas`.
