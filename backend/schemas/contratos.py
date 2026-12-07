from typing import Any, Literal, Optional
from pydantic import BaseModel, Field, model_validator

from backend.core.unidades import HORIZONTE_MAXIMO, ORCAMENTO_MAXIMO


class WorkloadInput(BaseModel):
    id: str
    nome: str
    instancia: str
    custo: int = Field(ge=0, description="Custo em R$/mês")
    valor: int = Field(ge=0, description="Retorno estimado em R$/mês")
    categoria: str = "Uso geral"
    vcpu: int = Field(default=0, ge=0)
    ram_gb: int = Field(default=0, ge=0)


class WorkloadOutput(WorkloadInput):
    razao_valor_custo: float


class OtimizarOrcamentoRequest(BaseModel):
    orcamento: int = Field(ge=0, le=ORCAMENTO_MAXIMO, description="Orçamento em R$/mês")
    workloads: list[WorkloadInput]
    modo_dp: Literal["iterativo", "memoizado"] = "iterativo"


class ResultadoAlgoritmoKnapsack(BaseModel):
    algoritmo: str
    orcamento: int
    itens_selecionados: list[WorkloadOutput]
    custo_total: int
    valor_total: int
    tabela_dp: Optional[list[list[Optional[int]]]] = None
    passos_reconstrucao: list[str]


class ComparativoOrcamento(BaseModel):
    ganho_valor_absoluto: int
    ganho_percentual: float
    pd_venceu: bool
    empate: bool


class MetricasAbordagemPD(BaseModel):
    valor_total: int
    estados_calculados: int
    estados_totais: int
    chamadas_recursivas: int = 0
    tempo_ms: float


class ConsistenciaPD(BaseModel):
    abordagem_principal: Literal["iterativo", "memoizado"]
    valor_iterativo: int
    valor_memoizado: int
    valores_iguais: bool
    metricas_iterativo: Optional[MetricasAbordagemPD] = None
    metricas_memoizado: Optional[MetricasAbordagemPD] = None


class OtimizarOrcamentoResponse(BaseModel):
    pd: ResultadoAlgoritmoKnapsack
    guloso: ResultadoAlgoritmoKnapsack
    comparativo: ComparativoOrcamento
    consistencia_pd: ConsistenciaPD


class ReservaGPUInput(BaseModel):
    id: str
    nome: str
    equipe: str
    inicio: int = Field(ge=0, lt=HORIZONTE_MAXIMO, description="Hora de início (0 a 23)")
    fim: int = Field(gt=0, le=HORIZONTE_MAXIMO, description="Hora de término (1 a 24)")
    valor: int = Field(ge=0, description="Retorno estimado da reserva em R$")
    gpu_tipo: str = "GPU do laboratório"

    @model_validator(mode="after")
    def validar_intervalo(self) -> "ReservaGPUInput":
        if self.fim <= self.inicio:
            raise ValueError("O horário de término (fim) deve ser maior que o início.")
        return self


class ReservaGPUOutput(ReservaGPUInput):
    duracao: int


class AgendarGPUsRequest(BaseModel):
    reservas: list[ReservaGPUInput]
    modo_dp: Literal["iterativo", "memoizado"] = "iterativo"


class ResultadoAlgoritmoInterval(BaseModel):
    algoritmo: str
    reservas_aceitas: list[ReservaGPUOutput]
    reservas_rejeitadas: list[ReservaGPUOutput]
    reservas_ordenadas: list[ReservaGPUOutput]
    predecessores: list[int]
    vetor_opt: list[int]
    valor_total: int
    passos_reconstrucao: list[str]


class ComparativoGPUs(BaseModel):
    ganho_sobre_termino: int
    ganho_percentual_termino: float
    ganho_sobre_valor: int
    ganho_percentual_valor: float
    pd_venceu_ambos: bool


class AgendarGPUsResponse(BaseModel):
    pd: ResultadoAlgoritmoInterval
    guloso_termino: ResultadoAlgoritmoInterval
    guloso_valor: ResultadoAlgoritmoInterval
    comparativo: ComparativoGPUs
    consistencia_pd: ConsistenciaPD


class CenarioOrcamentoSchema(BaseModel):
    id: str
    titulo: str
    descricao: str
    orcamento: int
    workloads: list[WorkloadOutput]
    destaque_adversarial: bool


class CenarioGPUSchema(BaseModel):
    id: str
    titulo: str
    descricao: str
    horizonte_fim: int
    reservas: list[ReservaGPUOutput]
    destaque_adversarial: bool


class PresetsResponse(BaseModel):
    unidades: dict[str, str]
    catalogo_aws: dict[str, Any]
    cenarios_orcamento: list[CenarioOrcamentoSchema]
    cenarios_gpu: list[CenarioGPUSchema]
