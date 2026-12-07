"""Consulta pública de preços em nuvem com cache em memória e fallback silencioso.

Busca preços sob demanda na Azure Retail Prices API (sem autenticação, timeout curto)
para manter referências atualizadas de custo mensal em R$. Em qualquer falha de rede,
timeout ou resposta inválida, retorna silenciosamente o snapshot local `catalog.json`.
"""

from __future__ import annotations

import copy
import json
import threading
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from typing import Any, Callable, Optional

from backend.core.dados.cenarios import carregar_catalogo_aws
from backend.core.unidades import converter_usd_para_brl

AZURE_RETAIL_PRICES_URL = "https://prices.azure.com/api/retail/prices"
TIMEOUT_PADRAO_SEGUNDOS = 2.5
CACHE_TTL_SEGUNDOS = 600.0
HORAS_MES = 730

# Mapeamento dos planos do CloudPilot para SKUs Linux equivalentes na região eastus.
MAPA_PLANOS_AZURE: dict[str, str] = {
    "Básico": "Standard_B2s",
    "Padrão": "Standard_D2s_v5",
    "Rápido": "Standard_F4s_v2",
    "Muita memória": "Standard_E4s_v5",
    "Com GPU": "Standard_NV6ads_A10_v5",
    "Com GPU maior": "Standard_NV12ads_A10_v5",
    "Supercomputador": "Standard_ND96asr_v4",
}

_lock = threading.Lock()
_cache: dict[str, Any] = {"dados": None, "expira_em": 0.0}


def _agora_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _montar_url_azure() -> str:
    filtro_skus = " or ".join(f"armSkuName eq '{sku}'" for sku in MAPA_PLANOS_AZURE.values())
    filtro = (
        "serviceName eq 'Virtual Machines' and armRegionName eq 'eastus' "
        f"and priceType eq 'Consumption' and ({filtro_skus})"
    )
    query = urllib.parse.urlencode({"$filter": filtro})
    return f"{AZURE_RETAIL_PRICES_URL}?{query}"


def _buscar_json_azure(timeout: float) -> dict[str, Any]:
    url = _montar_url_azure()
    req = urllib.request.Request(
        url,
        headers={"Accept": "application/json", "User-Agent": "CloudPilot/1.0"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resposta:
        if getattr(resposta, "status", 200) != 200:
            raise RuntimeError(f"Status inesperado da API de preços: {resposta.status}")
        return json.loads(resposta.read().decode("utf-8"))


def _extrair_precos_por_sku(payload: dict[str, Any]) -> dict[str, float]:
    itens = payload.get("Items")
    if not isinstance(itens, list):
        return {}

    precos: dict[str, float] = {}
    for item in itens:
        if not isinstance(item, dict):
            continue
        sku = item.get("armSkuName")
        preco_hora = item.get("retailPrice")
        moeda = item.get("currencyCode", "USD")
        produto = str(item.get("productName", ""))
        medidor = str(item.get("meterName", ""))

        if not sku or not isinstance(preco_hora, (int, float)) or preco_hora <= 0:
            continue
        if moeda != "USD":
            continue
        if "Windows" in produto or "Spot" in medidor or "Low Priority" in medidor:
            continue

        # Mantém o menor preço Linux padrão encontrado para o SKU.
        if sku not in precos or preco_hora < precos[sku]:
            precos[sku] = float(preco_hora)

    return precos


def _enriquecer_catalogo_local(catalogo: dict[str, Any]) -> dict[str, Any]:
    dados = copy.deepcopy(catalogo)
    dados["origem"] = "local"
    dados["origem_label"] = "Preços: Catálogo local"
    dados["provedor_api"] = "catalog.json"
    dados["atualizado_em"] = _agora_iso()
    return dados


def limpar_cache_precos() -> None:
    with _lock:
        _cache["dados"] = None
        _cache["expira_em"] = 0.0


def obter_catalogo_precos(
    forcar_atualizacao: bool = False,
    timeout: float = TIMEOUT_PADRAO_SEGUNDOS,
    fetcher: Optional[Callable[[float], dict[str, Any]]] = None,
) -> dict[str, Any]:
    """Retorna o catálogo com preços ao vivo ou fallback silencioso para `catalog.json`."""
    agora = time.monotonic()
    with _lock:
        if not forcar_atualizacao and _cache["dados"] is not None and agora < _cache["expira_em"]:
            return copy.deepcopy(_cache["dados"])

    catalogo_base = carregar_catalogo_aws()
    buscar = fetcher or _buscar_json_azure

    try:
        payload = buscar(timeout)
        precos_sku = _extrair_precos_por_sku(payload)
        if not precos_sku:
            raise ValueError("Nenhum preço válido retornado pela API pública.")

        dados = copy.deepcopy(catalogo_base)
        atualizados = 0
        for inst in dados.get("instancias", []):
            sku = MAPA_PLANOS_AZURE.get(inst.get("instancia", ""))
            if sku and sku in precos_sku:
                custo_mensal_brl = converter_usd_para_brl(precos_sku[sku] * HORAS_MES)
                if custo_mensal_brl > 0:
                    inst["custo_mensal"] = custo_mensal_brl
                    inst["referencia_azure"] = sku
                    atualizados += 1

        if atualizados == 0:
            raise ValueError("Nenhum plano do catálogo pôde ser atualizado com os dados da API.")

        dados["origem"] = "api"
        dados["origem_label"] = "Preços: API ao vivo"
        dados["provedor_api"] = "Azure Retail Prices API (eastus)"
        dados["atualizado_em"] = _agora_iso()
        dados["fonte"] = (
            "Preços sob demanda consultados ao vivo via Azure Retail Prices API (eastus), "
            "convertidos para R$/mês (730h/mês a R$ 5,50/US$)."
        )
    except Exception:
        dados = _enriquecer_catalogo_local(catalogo_base)

    with _lock:
        _cache["dados"] = copy.deepcopy(dados)
        _cache["expira_em"] = time.monotonic() + CACHE_TTL_SEGUNDOS

    return copy.deepcopy(dados)
