from fastapi.testclient import TestClient

from backend.main import app

cliente = TestClient(app)


def test_health():
    assert cliente.get("/health").json() == {"status": "ok"}


def test_presets():
    dados = cliente.get("/api/presets").json()
    assert dados["unidades"]["moeda"] == "R$"
    assert dados["catalogo_aws"]["origem"] in {"api", "local"}
    assert dados["catalogo_aws"]["origem_label"] in {"Preços: API ao vivo", "Preços: Catálogo local"}
    assert len(dados["cenarios_orcamento"]) >= 1
    assert len(dados["cenarios_gpu"]) >= 1


def test_otimizar_orcamento_lista_vazia_e_orcamento_zero():
    vazio = cliente.post("/api/otimizar-orcamento", json={"orcamento": 500, "workloads": []}).json()
    assert vazio["pd"]["valor_total"] == 0
    assert vazio["pd"]["itens_selecionados"] == []
    assert vazio["consistencia_pd"]["valores_iguais"]

    orc_zero = cliente.post(
        "/api/otimizar-orcamento",
        json={
            "orcamento": 0,
            "workloads": [{"id": "w1", "nome": "App", "instancia": "Básico", "custo": 100, "valor": 300}],
        },
    ).json()
    assert orc_zero["pd"]["valor_total"] == 0
    assert orc_zero["pd"]["custo_total"] == 0


def test_agendar_gpus_lista_vazia():
    dados = cliente.post("/api/agendar-gpus", json={"reservas": []}).json()
    assert dados["pd"]["valor_total"] == 0
    assert dados["pd"]["reservas_aceitas"] == []
    assert dados["consistencia_pd"]["valores_iguais"]


def test_otimizar_orcamento_com_preset():
    cenario = cliente.get("/api/presets").json()["cenarios_orcamento"][0]
    corpo = {"orcamento": cenario["orcamento"], "workloads": cenario["workloads"]}
    for modo in ("iterativo", "memoizado"):
        dados = cliente.post("/api/otimizar-orcamento", json={**corpo, "modo_dp": modo}).json()
        assert dados["consistencia_pd"]["valores_iguais"]
        assert dados["consistencia_pd"]["metricas_iterativo"]["valor_total"] == dados["pd"]["valor_total"]
        assert dados["consistencia_pd"]["metricas_memoizado"]["valor_total"] == dados["pd"]["valor_total"]
        assert dados["consistencia_pd"]["metricas_memoizado"]["estados_calculados"] > 0
        assert dados["comparativo"]["pd_venceu"]
        assert dados["pd"]["custo_total"] <= cenario["orcamento"]
        assert dados["comparativo"]["ganho_valor_absoluto"] == dados["pd"]["valor_total"] - dados["guloso"]["valor_total"]


def test_orcamento_acima_do_limite_e_rejeitado():
    resposta = cliente.post("/api/otimizar-orcamento", json={"orcamento": 10_001, "workloads": []})
    assert resposta.status_code == 422


def test_agendar_gpus_com_preset():
    cenario = cliente.get("/api/presets").json()["cenarios_gpu"][0]
    dados = cliente.post("/api/agendar-gpus", json={"reservas": cenario["reservas"]}).json()
    assert dados["consistencia_pd"]["valores_iguais"]
    assert dados["consistencia_pd"]["metricas_iterativo"]["estados_calculados"] == len(cenario["reservas"])
    assert dados["consistencia_pd"]["metricas_memoizado"]["chamadas_recursivas"] >= len(cenario["reservas"])
    assert dados["comparativo"]["pd_venceu_ambos"]
    assert dados["comparativo"]["ganho_sobre_termino"] == dados["pd"]["valor_total"] - dados["guloso_termino"]["valor_total"]
    assert dados["comparativo"]["ganho_sobre_valor"] == dados["pd"]["valor_total"] - dados["guloso_valor"]["valor_total"]
    for chave in ("pd", "guloso_termino", "guloso_valor"):
        total = len(dados[chave]["reservas_aceitas"]) + len(dados[chave]["reservas_rejeitadas"])
        assert total == len(cenario["reservas"])


def test_reserva_invalida_e_rejeitada():
    base = {"id": "r1", "nome": "Treino", "equipe": "ML", "valor": 100}
    for inicio, fim in ((5, 5), (8, 3), (10, 25)):
        resposta = cliente.post("/api/agendar-gpus", json={"reservas": [{**base, "inicio": inicio, "fim": fim}]})
        assert resposta.status_code == 422
