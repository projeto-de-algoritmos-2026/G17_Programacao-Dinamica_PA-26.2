import time
from typing import Optional

from backend.core.modelos import ResultadoKnapsack, Workload


def resolver_knapsack_iterativo(
    workloads: list[Workload],
    orcamento: int,
) -> ResultadoKnapsack:
    if orcamento < 0:
        raise ValueError("O orçamento não pode ser negativo.")

    inicio_t = time.perf_counter()
    n = len(workloads)
    dp: list[list[Optional[int]]] = [[0] * (orcamento + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        item = workloads[i - 1]
        if item.custo < 0:
            raise ValueError(f"Custo negativo não permitido: {item.nome}")

        for w in range(orcamento + 1):
            sem_item = dp[i - 1][w] or 0
            if item.custo <= w:
                com_item = item.valor + (dp[i - 1][w - item.custo] or 0)
                dp[i][w] = com_item if com_item > sem_item else sem_item
            else:
                dp[i][w] = sem_item

    escolhidos: list[Workload] = []
    passos: list[str] = []
    w = orcamento

    for i in range(n, 0, -1):
        item = workloads[i - 1]
        if item.custo <= w and dp[i][w] != dp[i - 1][w]:
            escolhidos.append(item)
            passos.append(
                f"Incluído '{item.nome}' (custo={item.custo}, valor={item.valor}): "
                f"dp[{i}][{w}]={dp[i][w]} != dp[{i - 1}][{w}]={dp[i - 1][w]}"
            )
            w -= item.custo
        else:
            passos.append(
                f"Descartado '{item.nome}': dp[{i}][{w}]={dp[i][w]} == dp[{i - 1}][{w}]={dp[i - 1][w]}"
            )

    escolhidos.reverse()
    estados_totais = n * (orcamento + 1)
    tempo_ms = round((time.perf_counter() - inicio_t) * 1000, 3)

    return ResultadoKnapsack(
        algoritmo="knapsack_dp_iterativo",
        orcamento=orcamento,
        itens_selecionados=escolhidos,
        custo_total=sum(item.custo for item in escolhidos),
        valor_total=dp[n][orcamento] or 0,
        tabela_dp=dp,
        passos_reconstrucao=passos,
        estados_calculados=estados_totais,
        estados_totais=estados_totais,
        chamadas_recursivas=0,
        tempo_ms=tempo_ms,
    )


def resolver_knapsack_memoizado(
    workloads: list[Workload],
    orcamento: int,
) -> ResultadoKnapsack:
    if orcamento < 0:
        raise ValueError("O orçamento não pode ser negativo.")

    for item in workloads:
        if item.custo < 0:
            raise ValueError(f"Custo negativo não permitido: {item.nome}")

    inicio_t = time.perf_counter()
    n = len(workloads)
    memo: dict[tuple[int, int], int] = {}
    chamadas = 0

    def solve(i: int, w: int) -> int:
        nonlocal chamadas
        chamadas += 1
        if i == 0:
            return 0
        chave = (i, w)
        if chave in memo:
            return memo[chave]

        item = workloads[i - 1]
        sem_item = solve(i - 1, w)
        if item.custo <= w:
            com_item = item.valor + solve(i - 1, w - item.custo)
            melhor = com_item if com_item > sem_item else sem_item
        else:
            melhor = sem_item

        memo[chave] = melhor
        return melhor

    valor_otimo = solve(n, orcamento)
    chamadas_solve = chamadas
    estados_visitados = len(memo)

    escolhidos: list[Workload] = []
    passos: list[str] = []
    w = orcamento

    for i in range(n, 0, -1):
        item = workloads[i - 1]
        atual = solve(i, w)
        sem_item = solve(i - 1, w)
        if item.custo <= w and atual != sem_item:
            escolhidos.append(item)
            passos.append(
                f"Incluído '{item.nome}' (custo={item.custo}, valor={item.valor}): "
                f"memo({i}, {w})={atual} != memo({i - 1}, {w})={sem_item}"
            )
            w -= item.custo
        else:
            passos.append(
                f"Descartado '{item.nome}': memo({i}, {w})={atual} == memo({i - 1}, {w})={sem_item}"
            )

    escolhidos.reverse()
    tempo_ms = round((time.perf_counter() - inicio_t) * 1000, 3)

    # Linha 0 é o caso base (0); nas demais, None marca estados nunca visitados na memoização.
    tabela_dp: list[list[Optional[int]]] = [
        [0] * (orcamento + 1) if i == 0 else [memo.get((i, cap)) for cap in range(orcamento + 1)]
        for i in range(n + 1)
    ]

    return ResultadoKnapsack(
        algoritmo="knapsack_dp_memoizado",
        orcamento=orcamento,
        itens_selecionados=escolhidos,
        custo_total=sum(item.custo for item in escolhidos),
        valor_total=valor_otimo,
        tabela_dp=tabela_dp,
        passos_reconstrucao=passos,
        estados_calculados=estados_visitados,
        estados_totais=n * (orcamento + 1),
        chamadas_recursivas=chamadas_solve,
        tempo_ms=tempo_ms,
    )
