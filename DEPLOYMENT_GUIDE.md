# Guia de implantação e execução local

Tudo o que segue usa apenas serviços gratuitos e não exige credenciais nem cartão de crédito.

## 1. Publicar o site no GitHub Pages

1. Crie uma conta gratuita no GitHub, se ainda não tiver.
2. Crie um repositório **público** chamado `atlas-da-economia-criativa` (sem README, para não conflitar).
3. No computador, dentro da pasta do projeto (PowerShell):

   ```powershell
   git init
   git add .
   git commit -m "Atlas da Economia Criativa Brasileira 1.0.0"
   git branch -M main
   git remote add origin https://github.com/<seu-usuario>/atlas-da-economia-criativa.git
   git push -u origin main
   ```

4. No GitHub, abra *Settings → Pages* e, em *Build and deployment → Source*, escolha **GitHub Actions**.
5. O workflow *Publicação no GitHub Pages* roda a cada envio para `main`. Ao terminar, o endereço aparece no resumo da execução, em geral `https://<seu-usuario>.github.io/atlas-da-economia-criativa/`.

Se o repositório tiver outro nome, nada muda: o workflow passa o nome como caminho base (`VITE_BASE`).

## 2. Executar a RAIS localmente

Requisitos: conexão que permita FTP (a maioria das redes domésticas permite), cerca de 3 GB livres por ano processado e de 30 a 90 minutos por ano, conforme a máquina.

```powershell
.\.venv\Scripts\Activate.ps1
python -m pipeline rais --anos 2023
# para testar rapidamente só com os arquivos cujo nome contém "SP":
python -m pipeline rais --anos 2023 --uf SP
python -m pipeline publicar
python -m pipeline relatorios
pytest
```

O que acontece: o conector lista os arquivos 7z do ano no FTP do PDET, baixa cada um para `data/raw/mte_rais/`, extrai com proteção contra caminhos maliciosos, lê em blocos de 500 mil linhas, agrega por município × subclasse CNAE × CBO e grava o resultado em `data/processed/rais_*_2023.parquet`. A publicação gera `public/data/rais.json`, e a página *Criatividade na indústria* passa a exibir Trident, ITCI e IICC. Depois de conferir o resultado, os arquivos 7z em `data/raw/mte_rais/` podem ser apagados.

Para incluir os resultados no site publicado, faça o commit de `public/data/rais.json` e envie para `main`.

**Atenção às séries:** anos até 2021 e a partir de 2022 não devem ser comparados diretamente (migração para o eSocial).

## 3. Novo CAGED

`python -m pipeline caged --inicio 202401` lista os arquivos da competência. A reconciliação MOV/FOR/EXC está descrita em `docs/sources/novo-caged.md` e ainda não foi automatizada.

## 4. Atualização periódica dos dados

O workflow `.github/workflows/update-data.yml` roda:

- **mensalmente** (dia 5): território, SICONFI e SALIC dos dois anos anteriores;
- **anualmente** (15 de março): pipeline completo, incluindo CEMPRE;
- **manualmente**, pela aba *Actions → Atualização de dados → Run workflow*.

Ele recalcula indicadores, roda os testes e abre um *pull request* com os dados atualizados, para revisão antes de publicar. A RAIS não é atualizada por esse workflow porque o processamento é pesado e deve ser conferido localmente.

Em *Settings → Actions → General → Workflow permissions*, habilite *Read and write permissions* e *Allow GitHub Actions to create and approve pull requests* para que o workflow possa abrir o *pull request*.

## 5. Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| Página em branco no Pages | Fonte do Pages não está em *GitHub Actions* | Passo 1.4 |
| "Os dados não puderam ser carregados" | `public/data` ausente ou desatualizado | `python -m pipeline publicar` e novo commit |
| Requisições ao IBGE lentas ou recusadas | Proteção do servidor contra excesso de acessos | Aumente `ATLAS_IBGE_PAUSE` (por exemplo, 8) e tente mais tarde; não contorne a proteção |
| `Activate.ps1` bloqueado | Política de execução do PowerShell | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
