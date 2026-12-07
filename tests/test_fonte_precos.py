from backend.core.dados.fonte_precos import (
    MAPA_PLANOS_AZURE,
    limpar_cache_precos,
    obter_catalogo_precos,
)


def test_fonte_precos_api_ao_vivo_com_mock():
    limpar_cache_precos()

    def fake_fetcher(_timeout: float) -> dict:
        return {
            "Items": [
                {
                    "armSkuName": MAPA_PLANOS_AZURE["Básico"],
                    "retailPrice": 0.05,
                    "currencyCode": "USD",
                    "productName": "Virtual Machines Bs Series",
                    "meterName": "B2s",
                },
                {
                    "armSkuName": MAPA_PLANOS_AZURE["Básico"],
                    "retailPrice": 0.01,
                    "currencyCode": "USD",
                    "productName": "Virtual Machines Bs Series",
                    "meterName": "B2s Spot",
                },
                {
                    "armSkuName": MAPA_PLANOS_AZURE["Padrão"],
                    "retailPrice": 0.10,
                    "currencyCode": "USD",
                    "productName": "Virtual Machines Dsv5 Series",
                    "meterName": "D2s v5",
                },
            ]
        }

    catalogo = obter_catalogo_precos(forcar_atualizacao=True, fetcher=fake_fetcher)
    assert catalogo["origem"] == "api"
    assert catalogo["origem_label"] == "Preços: API ao vivo"

    basico = next(i for i in catalogo["instancias"] if i["instancia"] == "Básico")
    # 0.05 * 730 * 5.50 = 200.75 -> 201 (Spot de 0.01 deve ser ignorado)
    assert basico["custo_mensal"] == 201


def test_fonte_precos_fallback_silencioso_quando_offline():
    limpar_cache_precos()

    def fetcher_offline(_timeout: float) -> dict:
        raise TimeoutError("Sem conexão")

    catalogo = obter_catalogo_precos(forcar_atualizacao=True, fetcher=fetcher_offline)
    assert catalogo["origem"] == "local"
    assert catalogo["origem_label"] == "Preços: Catálogo local"
    assert catalogo["moeda"] == "R$"
    assert len(catalogo["instancias"]) >= 1


def test_fonte_precos_usa_cache_em_memoria():
    limpar_cache_precos()
    chamadas = 0

    def fake_fetcher(_timeout: float) -> dict:
        nonlocal chamadas
        chamadas += 1
        return {
            "Items": [
                {
                    "armSkuName": MAPA_PLANOS_AZURE["Básico"],
                    "retailPrice": 0.04,
                    "currencyCode": "USD",
                    "productName": "Virtual Machines Bs Series",
                    "meterName": "B2s",
                }
            ]
        }

    primeiro = obter_catalogo_precos(forcar_atualizacao=True, fetcher=fake_fetcher)
    segundo = obter_catalogo_precos(forcar_atualizacao=False, fetcher=fake_fetcher)
    assert chamadas == 1
    assert primeiro["instancias"] == segundo["instancias"]

    obter_catalogo_precos(forcar_atualizacao=True, fetcher=fake_fetcher)
    assert chamadas == 2
