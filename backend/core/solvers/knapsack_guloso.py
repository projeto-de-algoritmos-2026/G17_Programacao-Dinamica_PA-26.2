from backend.core.modelos import ResultadoKnapsack, Workload


def resolver_knapsack_guloso(
    workloads: list[Workload],
    orcamento: int,
) -> ResultadoKnapsack:
    if orcamento < 0:
        raise ValueError("O orçamento não pode ser negativo.")

    ordenados = sorted(
        workloads,
        key=lambda item: (-item.razao_valor_custo, -item.valor, item.custo, item.id),
    )

    escolhidos: list[Workload] = []
    passos: list[str] = []
    custo_atual = 0
    valor_atual = 0

    for item in ordenados:
        if item.custo < 0:
            raise ValueError(f"Custo negativo não permitido: {item.nome}")

        if custo_atual + item.custo <= orcamento:
            escolhidos.append(item)
            custo_atual += item.custo
            valor_atual += item.valor
            passos.append(
                f"Selecionado '{item.nome}' (razão={item.razao_valor_custo}, "
                f"custo={item.custo}, valor={item.valor}) -> usado {custo_atual}/{orcamento}"
            )
        else:
            passos.append(
                f"Ignorado '{item.nome}' (razão={item.razao_valor_custo}, "
                f"custo={item.custo}): excede saldo {orcamento - custo_atual}"
            )

    return ResultadoKnapsack(
        algoritmo="knapsack_guloso_razao",
        orcamento=orcamento,
        itens_selecionados=escolhidos,
        custo_total=custo_atual,
        valor_total=valor_atual,
        tabela_dp=None,
        passos_reconstrucao=passos,
    )
