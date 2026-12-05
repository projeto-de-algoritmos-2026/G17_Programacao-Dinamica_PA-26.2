from pathlib import Path

from backend.core.dados.cenarios import (
    carregar_catalogo_aws,
    listar_cenarios_gpu,
    listar_cenarios_orcamento,
)
from backend.core.solvers.interval_dp import resolver_interval_iterativo
from backend.core.solvers.interval_guloso import (
    resolver_interval_guloso_termino,
    resolver_interval_guloso_valor,
)
from backend.core.solvers.knapsack_dp import resolver_knapsack_iterativo
from backend.core.solvers.knapsack_guloso import resolver_knapsack_guloso
from backend.core.unidades import HORIZONTE_MAXIMO, ORCAMENTO_MAXIMO, converter_usd_para_brl

RAIZ = Path(__file__).resolve().parent.parent


def test_cenarios_de_orcamento_validos():
    for cenario in listar_cenarios_orcamento():
        assert 0 < cenario.orcamento <= ORCAMENTO_MAXIMO
        assert len({w.id for w in cenario.workloads}) == len(cenario.workloads)


def test_cenarios_de_gpu_dentro_do_dia():
    for cenario in listar_cenarios_gpu():
        assert cenario.horizonte_fim == HORIZONTE_MAXIMO
        for r in cenario.reservas:
            assert 0 <= r.inicio < r.fim <= HORIZONTE_MAXIMO


def test_dp_vence_guloso_em_todos_os_cenarios():
    for c in listar_cenarios_orcamento():
        assert resolver_knapsack_iterativo(c.workloads, c.orcamento).valor_total > resolver_knapsack_guloso(
            c.workloads, c.orcamento
        ).valor_total
    for c in listar_cenarios_gpu():
        pd = resolver_interval_iterativo(c.reservas).valor_total
        assert pd > resolver_interval_guloso_termino(c.reservas).valor_total
        assert pd > resolver_interval_guloso_valor(c.reservas).valor_total


def test_catalogo_em_reais():
    catalogo = carregar_catalogo_aws()
    assert catalogo["moeda"] == "R$"
    assert catalogo["unidade_custo"] == "R$/mês"
    for inst in catalogo["instancias"]:
        assert isinstance(inst["custo_mensal"], int)
        assert not any(chave.endswith("_usd") for chave in inst)


def test_conversao_de_moeda():
    assert converter_usd_para_brl(30) == 165
    assert converter_usd_para_brl(0) == 0


def test_cenarios_workloads_usam_preco_do_catalogo():
    precos = {i["instancia"]: i["custo_mensal"] for i in carregar_catalogo_aws()["instancias"]}
    finops = next(c for c in listar_cenarios_orcamento() if c.id == "knapsack_finops_realista")
    for w in finops.workloads:
        assert w.custo == precos[w.instancia]


def test_nenhum_dolar_no_frontend():
    pasta = RAIZ / "frontend" / "src"
    if not pasta.exists():
        return
    for arquivo in pasta.rglob("*"):
        if arquivo.suffix in {".js", ".jsx", ".css", ".html"}:
            assert "US$" not in arquivo.read_text(encoding="utf-8"), arquivo
