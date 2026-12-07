from dataclasses import dataclass, field
from typing import Optional


@dataclass(frozen=True)
class Workload:
    """Serviço que pode entrar no orçamento. custo e valor em R$/mês."""

    id: str
    nome: str
    instancia: str
    custo: int
    valor: int
    categoria: str = "Uso geral"
    vcpu: int = 0
    ram_gb: int = 0

    @property
    def razao_valor_custo(self) -> float:
        if self.custo <= 0:
            return 0.0
        return round(self.valor / self.custo, 4)


@dataclass(frozen=True)
class ReservaGPU:
    """Pedido de uso da GPU. inicio e fim em horas (0 a 24); valor em R$."""

    id: str
    nome: str
    equipe: str
    inicio: int
    fim: int
    valor: int
    gpu_tipo: str = "GPU do laboratório"

    @property
    def duracao(self) -> int:
        return max(0, self.fim - self.inicio)


@dataclass
class ResultadoKnapsack:
    algoritmo: str
    orcamento: int
    itens_selecionados: list[Workload]
    custo_total: int
    valor_total: int
    tabela_dp: Optional[list[list[Optional[int]]]] = None
    passos_reconstrucao: list[str] = field(default_factory=list)
    estados_calculados: int = 0
    estados_totais: int = 0
    chamadas_recursivas: int = 0
    tempo_ms: float = 0.0


@dataclass
class ResultadoInterval:
    algoritmo: str
    reservas_selecionadas: list[ReservaGPU]
    valor_total: int
    reservas_ordenadas: list[ReservaGPU] = field(default_factory=list)
    predecessores: list[int] = field(default_factory=list)
    vetor_opt: list[int] = field(default_factory=list)
    passos_reconstrucao: list[str] = field(default_factory=list)
    estados_calculados: int = 0
    estados_totais: int = 0
    chamadas_recursivas: int = 0
    tempo_ms: float = 0.0


@dataclass(frozen=True)
class CenarioOrcamento:
    id: str
    titulo: str
    descricao: str
    orcamento: int
    workloads: list[Workload]
    destaque_adversarial: bool = False


@dataclass(frozen=True)
class CenarioGPU:
    id: str
    titulo: str
    descricao: str
    horizonte_fim: int
    reservas: list[ReservaGPU]
    destaque_adversarial: bool = False
