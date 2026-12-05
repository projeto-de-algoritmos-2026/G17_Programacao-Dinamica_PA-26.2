import random
from itertools import combinations

import pytest

from backend.core.modelos import Workload
from backend.core.solvers.knapsack_dp import (
    resolver_knapsack_iterativo,
    resolver_knapsack_memoizado,
)
from backend.core.solvers.knapsack_guloso import resolver_knapsack_guloso


def criar(custo, valor, i=0):
    return Workload(id=f"w{i}", nome=f"Workload {i}", instancia="t3.medium", custo=custo, valor=valor)


def forca_bruta(workloads, orcamento):
    melhor = 0
    for k in range(len(workloads) + 1):
        for combo in combinations(workloads, k):
            if sum(w.custo for w in combo) <= orcamento:
                melhor = max(melhor, sum(w.valor for w in combo))
    return melhor


def test_lista_vazia():
    res = resolver_knapsack_iterativo([], 1000)
    assert res.valor_total == 0
    assert res.itens_selecionados == []


def test_orcamento_zero():
    res = resolver_knapsack_iterativo([criar(100, 500)], 0)
    assert res.valor_total == 0


def test_orcamento_negativo():
    with pytest.raises(ValueError):
        resolver_knapsack_iterativo([criar(100, 500)], -1)
    with pytest.raises(ValueError):
        resolver_knapsack_guloso([criar(100, 500)], -1)


def test_guloso_cai_na_armadilha():
    itens = [criar(100, 350, 1), criar(500, 1600, 2), criar(500, 1600, 3), criar(400, 900, 4)]
    assert resolver_knapsack_iterativo(itens, 1000).valor_total == 3200
    assert resolver_knapsack_guloso(itens, 1000).valor_total == 2850


@pytest.mark.parametrize("semente", range(60))
def test_dp_igual_forca_bruta(semente):
    rng = random.Random(semente)
    itens = [criar(rng.randint(0, 400), rng.randint(0, 900), i) for i in range(rng.randint(0, 9))]
    orcamento = rng.randint(0, 1200)

    esperado = forca_bruta(itens, orcamento)
    iterativo = resolver_knapsack_iterativo(itens, orcamento)
    memoizado = resolver_knapsack_memoizado(itens, orcamento)
    guloso = resolver_knapsack_guloso(itens, orcamento)

    assert iterativo.valor_total == esperado
    assert memoizado.valor_total == esperado
    assert guloso.valor_total <= esperado

    for res in (iterativo, memoizado, guloso):
        assert res.custo_total <= orcamento
        assert res.custo_total == sum(w.custo for w in res.itens_selecionados)
        assert res.valor_total == sum(w.valor for w in res.itens_selecionados)
