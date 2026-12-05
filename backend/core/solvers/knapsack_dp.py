from backend.core.modelos import ResultadoKnapsack, Workload


def resolver_knapsack_iterativo(
    workloads: list[Workload],
    orcamento: int,
) -> ResultadoKnapsack:
    if orcamento < 0:
        raise ValueError("O orçamento não pode ser negativo.")

    n = len(workloads)
    dp = [[0] * (orcamento + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        item = workloads[i - 1]
        if item.custo < 0:
            raise ValueError(f"Custo negativo não permitido: {item.nome}")

        for w in range(orcamento + 1):
            sem_item = dp[i - 1][w]
            if item.custo <= w:
                com_item = item.valor + dp[i - 1][w - item.custo]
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

    return ResultadoKnapsack(
        algoritmo="knapsack_dp_iterativo",
        orcamento=orcamento,
        itens_selecionados=escolhidos,
        custo_total=sum(item.custo for item in escolhidos),
        valor_total=dp[n][orcamento],
        tabela_dp=dp,
        passos_reconstrucao=passos,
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

    n = len(workloads)
    memo: dict[tuple[int, int], int] = {}

    def solve(i: int, w: int) -> int:
        if i == 0 or w == 0:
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

    tabela_dp = [
        [memo.get((i, cap), 0) for cap in range(orcamento + 1)]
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
    )
