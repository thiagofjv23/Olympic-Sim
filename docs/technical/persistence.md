# Persistência e saves (Fase 4)

Documenta como uma campanha é salva, carregada, exportada e migrada.

## Camadas

```
Aplicação (SaveManager)
     │  depende da porta
     ▼
SaveRepository (interface)      ← a UI e a aplicação nunca tocam o Dexie
     ▲  implementa
DexieSaveRepository
     │
GameDatabase (Dexie) → IndexedDB
```

A interface nunca acessa o Dexie diretamente: fala com a `SaveManager`, que depende
apenas da porta `SaveRepository`. Trocar o Dexie por uma API HTTP no futuro é só uma
nova implementação da porta.

## GameSave

Um `GameSave` (ver glossário) embute o `World` inteiro mais metadados: `id`, `name`,
`schemaVersion`, `createdAt`/`updatedAt` (datas reais em ISO), `playerClubId` e
`seed`. A data do calendário do jogo vive dentro do `World` como `GameDate`.

Como o Mundo é reprodutível a partir da seed, o payload é grande mas coerente; a
listagem usa apenas `GameSaveMetadata` (sem carregar os atletas).

## Banco (Dexie)

`GameDatabase` declara o schema versionado em `version(1).stores({ saves: 'id, name, updatedAt' })`.
Cada mudança de schema **do banco** exige uma nova `version(n)` com sua migração
Dexie.

## Exportação / importação

`exportSave` embrulha o Save num envelope `{ format, schemaVersion, checksum, exportedAt, save }`.
`importSave` valida o formato, confere o **checksum** (FNV-1a) e migra o payload até
a versão atual antes de devolver o Save.

## Migrações de schema do Save

Separadas das migrações do banco: `CURRENT_SCHEMA_VERSION` e um registro
`SAVE_MIGRATIONS` (indexado pela versão de destino). `migrateSave` aplica as
migrações em sequência da versão do Save até a atual, e recusa Saves de uma versão
**futura** (produzidos por um jogo mais novo).

### Schema v6

A migração v5→v6 acrescenta `marketWindow`, `transferOffers`, `transferHistory`,
`contractHistory` e `transferredAthleteIds`. Ela também cria um `ClubLedger` para cada
clube. O `openingBalance` é inferido como reserva atual menos a soma do extrato existente,
preservando exatamente o saldo e todas as transações do save v5.

## Garantias verificadas por teste

- Round-trip export→import preserva o conteúdo; checksum adulterado é rejeitado.
- Save/load/list/delete sobre IndexedDB (via `fake-indexeddb`) preservam o Mundo.
- A listagem devolve metadados sem o Mundo embutido.
- Migração é no-op na versão atual e recusa versões futuras.
