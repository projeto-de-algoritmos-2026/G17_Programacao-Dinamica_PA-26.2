"""Unidades usadas em todo o projeto. Mude aqui e o resto acompanha.

- Dinheiro: sempre em reais (R$), valores inteiros (sem centavos).
- Custo e retorno de um workload: R$ por mês.
- Orçamento: R$ por mês.
- Horário de reserva de GPU: hora do dia (0 a 24), inteiro.
- Valor de uma reserva de GPU: retorno estimado em R$ pela reserva inteira.
"""

MOEDA = "R$"
CODIGO_MOEDA = "BRL"
UNIDADE_ORCAMENTO = "R$/mês"
UNIDADE_CUSTO = "R$/mês"
UNIDADE_RETORNO = "R$/mês"
UNIDADE_TEMPO = "h"
UNIDADE_VALOR_RESERVA = "R$"

# Cotação fixa usada só para converter o catálogo de referência da AWS (em dólar).
COTACAO_USD_BRL = 5.50

ORCAMENTO_MAXIMO = 10_000
HORIZONTE_MAXIMO = 24


def converter_usd_para_brl(valor_usd: float) -> int:
    return round(valor_usd * COTACAO_USD_BRL)


def descrever_unidades() -> dict[str, str]:
    return {
        "moeda": MOEDA,
        "codigo_moeda": CODIGO_MOEDA,
        "orcamento": UNIDADE_ORCAMENTO,
        "custo": UNIDADE_CUSTO,
        "retorno": UNIDADE_RETORNO,
        "tempo": UNIDADE_TEMPO,
        "valor_reserva": UNIDADE_VALOR_RESERVA,
    }
