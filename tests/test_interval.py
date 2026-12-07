import random
from itertools import combinations

import pytest

from backend.core.modelos import ReservaGPU
from backend.core.solvers.interval_dp import (
    calcular_predecessores,
    resolver_interval_iterativo,
    resolver_interval_memoizado,
)
from backend.core.solvers.interval_guloso import (
    resolver_interval_guloso_termino,
    resolver_interval_guloso_valor,
)


def criar(inicio, fim, valor, i=0):
    return ReservaGPU(id=f"r{i}", nome=f"Reserva {i}", equipe="Equipe", inicio=inicio, fim=fim, valor=valor)


def compativeis(reservas):
    ordenadas = sorted(reservas, key=lambda r: r.inicio)
    return all(a.fim <= b.inicio for a, b in zip(ordenadas, ordenadas[1:]))


def forca_bruta(reservas):
    melhor = 0
    for k in range(len(reservas) + 1):
        for combo in combinations(reservas, k):
            if compativeis(combo):
                melhor = max(melhor, sum(r.valor for r in combo))
    return melhor


def test_lista_vazia():
    assert resolver_interval_iterativo([]).valor_total == 0
    assert resolver_interval_memoizado([]).valor_total == 0


def test_lista_vazia_gulosos():
    for solver in (resolver_interval_guloso_termino, resolver_interval_guloso_valor):
        res = solver([])
        assert res.valor_total == 0
        assert res.reservas_selecionadas == []
        assert res.reservas_ordenadas == []


def test_reserva_unica():
    reservas = [criar(2, 6, 300, 1)]
    for solver in (
        resolver_interval_iterativo,
        resolver_interval_memoizado,
        resolver_interval_guloso_termino,
        resolver_interval_guloso_valor,
    ):
        res = solver(reservas)
        assert res.valor_total == 300
        assert [r.id for r in res.reservas_selecionadas] == ["r1"]


def test_reservas_conflito_total():
    reservas = [criar(1, 10, 400, 1), criar(2, 8, 900, 2), criar(0, 12, 600, 3)]
    for solver in (resolver_interval_iterativo, resolver_interval_memoizado):
        res = solver(reservas)
        assert res.valor_total == 900
        assert [r.id for r in res.reservas_selecionadas] == ["r2"]
        assert compativeis(res.reservas_selecionadas)

    for solver in (resolver_interval_guloso_termino, resolver_interval_guloso_valor):
        res = solver(reservas)
        assert len(res.reservas_selecionadas) == 1
        assert compativeis(res.reservas_selecionadas)


def test_reservas_mesmo_horario():
    reservas = [criar(4, 9, 200, 1), criar(4, 9, 750, 2), criar(4, 9, 500, 3)]
    for solver in (resolver_interval_iterativo, resolver_interval_memoizado):
        res = solver(reservas)
        assert res.valor_total == 750
        assert [r.id for r in res.reservas_selecionadas] == ["r2"]
        assert compativeis(res.reservas_selecionadas)


def test_metricas_interval_iterativo_e_memoizado():
    reservas = [criar(1, 4, 200, 1), criar(2, 11, 1200, 2), criar(3, 7, 800, 3), criar(8, 12, 800, 4)]
    it = resolver_interval_iterativo(reservas)
    mm = resolver_interval_memoizado(reservas)

    assert it.estados_totais == len(reservas)
    assert it.estados_calculados == len(reservas)
    assert mm.estados_totais == len(reservas)
    assert mm.estados_calculados == len(reservas)
    assert mm.chamadas_recursivas >= mm.estados_calculados
    assert it.tempo_ms >= 0
    assert mm.tempo_ms >= 0


def test_reservas_encostadas_nao_conflitam():
    reservas = [criar(0, 5, 100, 1), criar(5, 10, 100, 2)]
    assert resolver_interval_iterativo(reservas).valor_total == 200


def test_predecessores():
    ordenadas = [criar(0, 3, 1, 1), criar(2, 5, 1, 2), criar(4, 7, 1, 3), criar(6, 9, 1, 4)]
    assert calcular_predecessores(ordenadas) == [0, 0, 0, 1, 2]


def test_gulosos_caem_na_armadilha():
    reservas = [
        criar(1, 4, 200, 1),
        criar(2, 11, 1200, 2),
        criar(3, 7, 800, 3),
        criar(8, 12, 800, 4),
        criar(13, 16, 500, 5),
    ]
    assert resolver_interval_iterativo(reservas).valor_total == 2100
    assert resolver_interval_guloso_termino(reservas).valor_total == 1500
    assert resolver_interval_guloso_valor(reservas).valor_total == 1700


@pytest.mark.parametrize("semente", range(60))
def test_dp_igual_forca_bruta(semente):
    rng = random.Random(semente)
    reservas = []
    for i in range(rng.randint(0, 9)):
        inicio = rng.randint(0, 22)
        reservas.append(criar(inicio, rng.randint(inicio + 1, 24), rng.randint(0, 2000), i))

    esperado = forca_bruta(reservas)
    resultados = [
        resolver_interval_iterativo(reservas),
        resolver_interval_memoizado(reservas),
        resolver_interval_guloso_termino(reservas),
        resolver_interval_guloso_valor(reservas),
    ]

    assert resultados[0].valor_total == esperado
    assert resultados[1].valor_total == esperado
    for res in resultados:
        assert res.valor_total <= esperado
        assert compativeis(res.reservas_selecionadas)
        assert res.valor_total == sum(r.valor for r in res.reservas_selecionadas)
