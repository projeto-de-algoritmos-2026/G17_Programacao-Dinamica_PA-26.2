<h1><font size="6"><b>CloudPilot</b></font><br></h1>
<h3><b>Número da Lista:</b> 17<br></h3>
<h3><i>Conteúdo da disciplina:</i> Programação Dinâmica<br></h3>
<h3>Alunos</h3>

| Matrícula | Aluno |
|-----------|----------------------------------|
| 251013660 | Matheus Moretti Soares           |
| 251019771 | Daniel Filipe Borges de Oliveira |

---

## Sobre
O **CloudPilot** é uma ferramenta web que ajuda a decidir **como gastar recursos de computação**. Você coloca os dados e ele escolhe a opção de maior retorno, em dois problemas:

- **Orçamento de servidores:** com o que dá para gastar no mês (por exemplo, os R$ 1.000 de uma empresa júnior), quais serviços colocar no ar para ter o maior retorno? Resolvido com o **Problema da Mochila 0/1**.
- **Reservas de GPU:** vários grupos pedem a GPU do laboratório em horários que se cruzam. Quais pedidos aceitar para o dia render mais? Resolvido com **escalonamento de intervalos com peso** (*weighted interval scheduling*).

Cada problema roda a **programação dinâmica** (versões iterativa e memoizada) e **algoritmos gulosos** (um no orçamento, dois nas reservas de GPU), e compara os resultados em reais. O guloso decide rápido, mas cai em armadilhas; os cenários prontos mostram exatamente onde.

O site também mostra como a programação dinâmica chegou à resposta: no orçamento, a tabela `dp[i][w]` (com destaque isolado do *backtracking* e paginação para orçamentos grandes) e o comparador de métricas entre as versões iterativa e memoizada; nas reservas de GPU, os pedidos na ordem de término com inspeção interativa de `p(j)`, `OPT(j)` e conflitos descartados.

Entre os recursos da interface estão recálculo automático em tempo real (incluindo controle deslizante de orçamento $W$), ordenação e filtros das listas de entrada, destaque explícito do custo da armadilha gulosa, resumo copiável da alocação e consulta opcional a preços públicos em tempo real (Azure Retail Prices API) com fallback automático para o catálogo local.

Todos os valores estão em **reais (R$)**: custo e retorno em R$/mês, horários em horas do dia (0h a 24h). As unidades ficam em [`backend/core/unidades.py`](backend/core/unidades.py).

## Screenshots
<table align="center">
  <!-- LINHA 1 -->
  <tr>
    <td align="center">
      <b>1. Página inicial</b><br>
      <img src="assets/images/inicio.png" width="400">
    </td>
    <td align="center">
      <b>2. Orçamento: dados de entrada</b><br>
      <img src="assets/images/orcamento-configuracoes.png" width="400">
    </td>
  </tr>

  <!-- LINHA 2 -->
  <tr>
    <td align="center">
      <b>3. Orçamento: resultado e tabela dp</b><br>
      <img src="assets/images/orcamento-resultados.png" width="400">
    </td>
    <td align="center">
      <b>4. Reservas de GPU: o dia e o vetor OPT</b><br>
      <img src="assets/images/reservas-gpu.png" width="400">
    </td>
  </tr>
</table>

## Instalação

**Linguagens:** Python e JavaScript · **Frameworks:** FastAPI e React (Vite) · **Pré-requisitos:** Python 3.12+, Node.js 20.19+ e Git

```bash
git clone https://github.com/projeto-de-algoritmos-2026/G17_Programacao-Dinamica_PA-26.2.git
```

```bash
cd G17_Programacao-Dinamica_PA-26.2
```

```bash
python -m venv venv
```

```bash
source venv/bin/activate        # Windows: venv\Scripts\activate
```

```bash
pip install -r backend/requirements.txt
```

```bash
cd frontend && npm install && cd ..
```

## Uso
Em um terminal, na raiz do projeto, suba o backend:

```bash
uvicorn backend.main:app --reload
```

Em outro terminal, suba o frontend:

```bash
cd frontend && npm run dev
```

Acesse http://localhost:5173. O Vite repassa as chamadas de `/api` para o backend na porta 8000, então os dois precisam estar rodando.

Em cada página: escolha um cenário pronto (os marcados com “armadilha” foram montados para o guloso errar) ou edite a tabela, e clique em **Calcular**.

## Testes
```bash
pip install -r backend/requirements-dev.txt
python -m pytest
```

Os testes comparam a PD com força bruta em entradas aleatórias, conferem que os gulosos caem nas armadilhas dos cenários e testam a API.

## Estrutura
```
backend/
  core/solvers/   mochila e interval scheduling (PD e guloso)
  core/dados/     cenários prontos, catálogo local (catalog.json) e fonte ao vivo (fonte_precos.py)
  core/unidades.py
  api/            rotas FastAPI (/api/presets, /api/otimizar-orcamento, /api/agendar-gpus)
  schemas/        contratos Pydantic
frontend/src/
  api/            cliente HTTP para o backend
  hooks/          carregamento em cache e atualização dos presets
  paginas/        uma página por arquivo (Inicio, Orcamento, ReservasGPU)
  componentes/    peças reaproveitadas (TabelaMochila, CronogramaGPU, Placar, SeletorModoDp, etc.)
  estilos/        CSS global e das páginas de ferramenta
  utils/          formatação em R$, mochila da demonstração e cópia de resumo
  rotas.jsx       lista de páginas (adicione aqui as novas)
tests/            testes com pytest (solvers, cenários, fonte de preços e API)
```

## Outros
Os planos do catálogo (Básico, Padrão, Rápido, Muita memória, Com GPU...) têm fallback local baseado em preços de referência da AWS (`us-east-1`, sob demanda) em [`catalog.json`](backend/core/dados/catalog.json), convertidos de dólar a R$ 5,50 e arredondados. Quando há conexão à internet, [`fonte_precos.py`](backend/core/dados/fonte_precos.py) consulta a Azure Retail Prices API (sem autenticação, com cache em memória e timeout curto) para atualizar os valores de referência em tempo real, exibindo a origem ativa na interface.
