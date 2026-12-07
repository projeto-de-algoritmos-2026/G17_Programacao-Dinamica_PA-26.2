from fastapi import APIRouter

from backend.core.dados.cenarios import (
    listar_cenarios_gpu,
    listar_cenarios_orcamento,
)
from backend.core.dados.fonte_precos import obter_catalogo_precos
from backend.core.modelos import (
    ReservaGPU,
    ResultadoInterval,
    ResultadoKnapsack,
    Workload,
)
from backend.core.unidades import descrever_unidades
from backend.core.solvers.interval_dp import (
    resolver_interval_iterativo,
    resolver_interval_memoizado,
)
from backend.core.solvers.interval_guloso import (
    resolver_interval_guloso_termino,
    resolver_interval_guloso_valor,
)
from backend.core.solvers.knapsack_dp import (
    resolver_knapsack_iterativo,
    resolver_knapsack_memoizado,
)
from backend.core.solvers.knapsack_guloso import resolver_knapsack_guloso
from backend.schemas.contratos import (
    AgendarGPUsRequest,
    AgendarGPUsResponse,
    CenarioGPUSchema,
    CenarioOrcamentoSchema,
    ComparativoGPUs,
    ComparativoOrcamento,
    ConsistenciaPD,
    MetricasAbordagemPD,
    OtimizarOrcamentoRequest,
    OtimizarOrcamentoResponse,
    PresetsResponse,
    ReservaGPUOutput,
    ResultadoAlgoritmoInterval,
    ResultadoAlgoritmoKnapsack,
    WorkloadOutput,
)

router = APIRouter(prefix="/api", tags=["CloudPilot"])


def _workload_para_output(w: Workload) -> WorkloadOutput:
    return WorkloadOutput(
        id=w.id,
        nome=w.nome,
        instancia=w.instancia,
        custo=w.custo,
        valor=w.valor,
        categoria=w.categoria,
        vcpu=w.vcpu,
        ram_gb=w.ram_gb,
        razao_valor_custo=w.razao_valor_custo,
    )


def _reserva_para_output(r: ReservaGPU) -> ReservaGPUOutput:
    return ReservaGPUOutput(
        id=r.id,
        nome=r.nome,
        equipe=r.equipe,
        inicio=r.inicio,
        fim=r.fim,
        valor=r.valor,
        gpu_tipo=r.gpu_tipo,
        duracao=r.duracao,
    )


def _knapsack_para_schema(res: ResultadoKnapsack) -> ResultadoAlgoritmoKnapsack:
    return ResultadoAlgoritmoKnapsack(
        algoritmo=res.algoritmo,
        orcamento=res.orcamento,
        itens_selecionados=[_workload_para_output(w) for w in res.itens_selecionados],
        custo_total=res.custo_total,
        valor_total=res.valor_total,
        tabela_dp=res.tabela_dp,
        passos_reconstrucao=res.passos_reconstrucao,
    )


def _interval_para_schema(
    res: ResultadoInterval,
    todas_reservas: list[ReservaGPU],
) -> ResultadoAlgoritmoInterval:
    aceitas_ids = {r.id for r in res.reservas_selecionadas}
    rejeitadas = [r for r in res.reservas_ordenadas if r.id not in aceitas_ids]
    if not res.reservas_ordenadas:
        rejeitadas = [r for r in todas_reservas if r.id not in aceitas_ids]

    return ResultadoAlgoritmoInterval(
        algoritmo=res.algoritmo,
        reservas_aceitas=[_reserva_para_output(r) for r in res.reservas_selecionadas],
        reservas_rejeitadas=[_reserva_para_output(r) for r in rejeitadas],
        reservas_ordenadas=[_reserva_para_output(r) for r in res.reservas_ordenadas],
        predecessores=res.predecessores,
        vetor_opt=res.vetor_opt,
        valor_total=res.valor_total,
        passos_reconstrucao=res.passos_reconstrucao,
    )


def _ganho_percentual(valor_pd: int, valor_base: int) -> float:
    if valor_base <= 0:
        return 0.0
    return round(((valor_pd - valor_base) / valor_base) * 100, 2)


def _metricas_pd(res: ResultadoKnapsack | ResultadoInterval) -> MetricasAbordagemPD:
    return MetricasAbordagemPD(
        valor_total=res.valor_total,
        estados_calculados=res.estados_calculados,
        estados_totais=res.estados_totais,
        chamadas_recursivas=res.chamadas_recursivas,
        tempo_ms=res.tempo_ms,
    )


def _montar_consistencia_pd(
    modo_dp: str,
    res_iterativo: ResultadoKnapsack | ResultadoInterval,
    res_memoizado: ResultadoKnapsack | ResultadoInterval,
) -> ConsistenciaPD:
    return ConsistenciaPD(
        abordagem_principal=modo_dp,
        valor_iterativo=res_iterativo.valor_total,
        valor_memoizado=res_memoizado.valor_total,
        valores_iguais=res_iterativo.valor_total == res_memoizado.valor_total,
        metricas_iterativo=_metricas_pd(res_iterativo),
        metricas_memoizado=_metricas_pd(res_memoizado),
    )


@router.get("/presets", response_model=PresetsResponse)
def obter_presets(atualizar_precos: bool = False) -> PresetsResponse:
    catalogo = obter_catalogo_precos(forcar_atualizacao=atualizar_precos)
    cenarios_orc = [
        CenarioOrcamentoSchema(
            id=c.id,
            titulo=c.titulo,
            descricao=c.descricao,
            orcamento=c.orcamento,
            workloads=[_workload_para_output(w) for w in c.workloads],
            destaque_adversarial=c.destaque_adversarial,
        )
        for c in listar_cenarios_orcamento()
    ]
    cenarios_gpu = [
        CenarioGPUSchema(
            id=c.id,
            titulo=c.titulo,
            descricao=c.descricao,
            horizonte_fim=c.horizonte_fim,
            reservas=[_reserva_para_output(r) for r in c.reservas],
            destaque_adversarial=c.destaque_adversarial,
        )
        for c in listar_cenarios_gpu()
    ]
    return PresetsResponse(
        unidades=descrever_unidades(),
        catalogo_aws=catalogo,
        cenarios_orcamento=cenarios_orc,
        cenarios_gpu=cenarios_gpu,
    )


@router.post("/otimizar-orcamento", response_model=OtimizarOrcamentoResponse)
def otimizar_orcamento(payload: OtimizarOrcamentoRequest) -> OtimizarOrcamentoResponse:
    workloads = [
        Workload(
            id=w.id,
            nome=w.nome,
            instancia=w.instancia,
            custo=w.custo,
            valor=w.valor,
            categoria=w.categoria,
            vcpu=w.vcpu,
            ram_gb=w.ram_gb,
        )
        for w in payload.workloads
    ]

    res_iterativo = resolver_knapsack_iterativo(workloads, payload.orcamento)
    res_memoizado = resolver_knapsack_memoizado(workloads, payload.orcamento)
    res_pd = res_iterativo if payload.modo_dp == "iterativo" else res_memoizado
    res_guloso = resolver_knapsack_guloso(workloads, payload.orcamento)

    ganho_abs = res_pd.valor_total - res_guloso.valor_total
    comparativo = ComparativoOrcamento(
        ganho_valor_absoluto=ganho_abs,
        ganho_percentual=_ganho_percentual(res_pd.valor_total, res_guloso.valor_total),
        pd_venceu=ganho_abs > 0,
        empate=ganho_abs == 0,
    )
    consistencia = _montar_consistencia_pd(payload.modo_dp, res_iterativo, res_memoizado)

    return OtimizarOrcamentoResponse(
        pd=_knapsack_para_schema(res_pd),
        guloso=_knapsack_para_schema(res_guloso),
        comparativo=comparativo,
        consistencia_pd=consistencia,
    )


@router.post("/agendar-gpus", response_model=AgendarGPUsResponse)
def agendar_gpus(payload: AgendarGPUsRequest) -> AgendarGPUsResponse:
    reservas = [
        ReservaGPU(
            id=r.id,
            nome=r.nome,
            equipe=r.equipe,
            inicio=r.inicio,
            fim=r.fim,
            valor=r.valor,
            gpu_tipo=r.gpu_tipo,
        )
        for r in payload.reservas
    ]

    res_iterativo = resolver_interval_iterativo(reservas)
    res_memoizado = resolver_interval_memoizado(reservas)
    res_pd = res_iterativo if payload.modo_dp == "iterativo" else res_memoizado
    res_termino = resolver_interval_guloso_termino(reservas)
    res_valor = resolver_interval_guloso_valor(reservas)

    ganho_termino = res_pd.valor_total - res_termino.valor_total
    ganho_valor = res_pd.valor_total - res_valor.valor_total

    comparativo = ComparativoGPUs(
        ganho_sobre_termino=ganho_termino,
        ganho_percentual_termino=_ganho_percentual(res_pd.valor_total, res_termino.valor_total),
        ganho_sobre_valor=ganho_valor,
        ganho_percentual_valor=_ganho_percentual(res_pd.valor_total, res_valor.valor_total),
        pd_venceu_ambos=ganho_termino > 0 and ganho_valor > 0,
    )
    consistencia = _montar_consistencia_pd(payload.modo_dp, res_iterativo, res_memoizado)

    return AgendarGPUsResponse(
        pd=_interval_para_schema(res_pd, reservas),
        guloso_termino=_interval_para_schema(res_termino, reservas),
        guloso_valor=_interval_para_schema(res_valor, reservas),
        comparativo=comparativo,
        consistencia_pd=consistencia,
    )
