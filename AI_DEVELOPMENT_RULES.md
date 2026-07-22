# Regras para desenvolvimento com IA

Estas regras valem para qualquer contribuição — humana ou de IA — a este projeto.

## Regras obrigatórias

1. Não criar uma nova entidade sem atualizar o glossário (`docs/vision/glossary.md`).
2. Não acessar o banco de dados diretamente a partir de componentes; use repositórios.
3. Toda fórmula deve ficar na camada de domínio ou em configuração — nunca na interface.
4. Toda alteração de schema exige uma migration.
5. Todo novo sistema exige testes unitários.
6. Não usar números mágicos; extraia para configuração ou constantes nomeadas.
7. Não duplicar regras de negócio em telas diferentes.
8. Não alterar contratos públicos sem documentar.
9. Sempre executar testes (`npm run test`) e verificação de tipos (`npm run typecheck`).
10. Cada tarefa deve modificar um escopo pequeno.
11. Não implementar funcionalidades fora da tarefa solicitada.
12. Toda aleatoriedade relevante deve usar o gerador com seed (`SeededRandomGenerator`).

## Formato recomendado de solicitação

```
Objetivo:
Arquivos permitidos:
Arquivos proibidos:
Regras de negócio:
Critérios de aceite:
Testes necessários:
Documentação a atualizar:
```

Peça escopos pequenos e verificáveis. Em vez de "Implemente todo o sistema de
competições", peça "Implemente a entidade CompetitionTemplate e seus testes, sem
criar interface e sem alterar o banco".

## Camadas da arquitetura

```
Presentation  →  Application  →  Domain  →  Repositories  →  IndexedDB / servidor
```

- **Domain**: regras puras (simulação, progressão, finanças, recordes). Não conhece
  Vue, HTML ou banco.
- **Application**: casos de uso (avançar dia, simular competição, fechar temporada).
- **Infrastructure**: Dexie, gerador aleatório, exportação/importação, logs.
- **Presentation**: páginas, componentes, navegação, formatação.
