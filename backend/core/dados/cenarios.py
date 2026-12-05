import json
from pathlib import Path

from backend.core.modelos import CenarioGPU, CenarioOrcamento, ReservaGPU, Workload

_DADOS_DIR = Path(__file__).resolve().parent
_CATALOG_PATH = _DADOS_DIR / "catalog.json"


def carregar_catalogo_aws() -> dict:
    with _CATALOG_PATH.open("r", encoding="utf-8") as arquivo:
        return json.load(arquivo)


def listar_cenarios_orcamento() -> list[CenarioOrcamento]:
    return [
        CenarioOrcamento(
            id="knapsack_armadilha_gulosa",
            titulo="Armadilha Gulosa (Razão Retorno/Custo Falha)",
            descricao=(
                "Orçamento de R$ 1.000/mês. Um workload barato com altíssima razão retorno/custo "
                "atrai o guloso e impede a dupla ótima, que preenche 100% do orçamento."
            ),
            orcamento=1000,
            destaque_adversarial=True,
            workloads=[
                Workload(
                    id="w1",
                    nome="Cron Job Auxiliar",
                    instancia="t3.medium",
                    custo=100,
                    valor=350,
                    categoria="General Purpose",
                    vcpu=2,
                    ram_gb=4,
                ),
                Workload(
                    id="w2",
                    nome="Cluster Treinamento PyTorch",
                    instancia="g5.xlarge",
                    custo=500,
                    valor=1600,
                    categoria="Accelerated Computing",
                    vcpu=4,
                    ram_gb=16,
                ),
                Workload(
                    id="w3",
                    nome="Data Lake Spark Noturno",
                    instancia="r6i.xlarge",
                    custo=500,
                    valor=1600,
                    categoria="Memory Optimized",
                    vcpu=4,
                    ram_gb=32,
                ),
                Workload(
                    id="w4",
                    nome="Gateway API Secundário",
                    instancia="m6i.large",
                    custo=400,
                    valor=900,
                    categoria="General Purpose",
                    vcpu=2,
                    ram_gb=8,
                ),
            ],
        ),
        CenarioOrcamento(
            id="knapsack_finops_realista",
            titulo="Carteira FinOps — Instâncias AWS (R$ 5.000/mês)",
            descricao=(
                "Instâncias AWS com preço de catálogo em R$/mês. Escolhe o conjunto que "
                "maximiza o retorno mensal sem passar do teto de R$ 5.000."
            ),
            orcamento=5000,
            destaque_adversarial=False,
            workloads=[
                Workload(
                    id="f1",
                    nome="Ingress & Auth API",
                    instancia="t3.medium",
                    custo=165,
                    valor=520,
                    categoria="General Purpose",
                    vcpu=2,
                    ram_gb=4,
                ),
                Workload(
                    id="f2",
                    nome="Worker de Filas",
                    instancia="m6i.large",
                    custo=385,
                    valor=1150,
                    categoria="General Purpose",
                    vcpu=2,
                    ram_gb=8,
                ),
                Workload(
                    id="f3",
                    nome="Pipeline ETL",
                    instancia="c6i.xlarge",
                    custo=682,
                    valor=1850,
                    categoria="Compute Optimized",
                    vcpu=4,
                    ram_gb=8,
                ),
                Workload(
                    id="f4",
                    nome="Redis Feature Store",
                    instancia="r6i.xlarge",
                    custo=1012,
                    valor=2650,
                    categoria="Memory Optimized",
                    vcpu=4,
                    ram_gb=32,
                ),
                Workload(
                    id="f5",
                    nome="Inferência LLM",
                    instancia="g5.xlarge",
                    custo=4042,
                    valor=10400,
                    categoria="Accelerated Computing",
                    vcpu=4,
                    ram_gb=16,
                ),
                Workload(
                    id="f6",
                    nome="Banco Analítico",
                    instancia="r6i.xlarge",
                    custo=1012,
                    valor=2600,
                    categoria="Memory Optimized",
                    vcpu=4,
                    ram_gb=32,
                ),
            ],
        ),
    ]


def listar_cenarios_gpu() -> list[CenarioGPU]:
    return [
        CenarioGPU(
            id="gpu_dupla_armadilha_gulosa",
            titulo="Armadilha Dupla (EFT e Maior Valor Perdem)",
            descricao=(
                "Cenário desenhado onde tanto o guloso 'termina mais cedo' quanto o guloso "
                "'maior valor primeiro' escolhem subconjuntos subótimos frente à PD. "
                "Horários em horas do dia; valor de cada reserva em R$."
            ),
            horizonte_fim=24,
            destaque_adversarial=True,
            reservas=[
                ReservaGPU(
                    id="g1",
                    nome="Dev Notebook Exploratório",
                    equipe="Data Science",
                    inicio=1,
                    fim=4,
                    valor=200,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="g2",
                    nome="Fine-tuning LLaMA-8B",
                    equipe="NLP Core",
                    inicio=2,
                    fim=11,
                    valor=1200,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="g3",
                    nome="Inferência Batch Visão",
                    equipe="Computer Vision",
                    inicio=3,
                    fim=7,
                    valor=800,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="g4",
                    nome="Eval Benchmark Diário",
                    equipe="MLOps",
                    inicio=8,
                    fim=12,
                    valor=800,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="g5",
                    nome="Indexação Vetorial RAG",
                    equipe="Search AI",
                    inicio=13,
                    fim=16,
                    valor=500,
                    gpu_tipo="NVIDIA A100",
                ),
            ],
        ),
        CenarioGPU(
            id="gpu_cluster_24h",
            titulo="Agenda Diária do Cluster A100 (0h–24h)",
            descricao=(
                "Fila de solicitações de treino, validação e inferência em um nó A100 "
                "ao longo de um dia operacional (0h a 24h). Valor de cada reserva em R$."
            ),
            horizonte_fim=24,
            destaque_adversarial=False,
            reservas=[
                ReservaGPU(
                    id="d1",
                    nome="Pré-processamento Áudio",
                    equipe="Speech",
                    inicio=0,
                    fim=5,
                    valor=450,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="d2",
                    nome="Treino Detecção Fraude",
                    equipe="Risk ML",
                    inicio=2,
                    fim=9,
                    valor=1100,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="d3",
                    nome="Embeddings Produto",
                    equipe="RecSys",
                    inicio=6,
                    fim=11,
                    valor=850,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="d4",
                    nome="Quantização FP8",
                    equipe="Platform",
                    inicio=10,
                    fim=15,
                    valor=900,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="d5",
                    nome="Treino Longo Multimodal",
                    equipe="Research",
                    inicio=11,
                    fim=21,
                    valor=1900,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="d6",
                    nome="Batch Scoring Noturno",
                    equipe="Growth",
                    inicio=16,
                    fim=20,
                    valor=950,
                    gpu_tipo="NVIDIA A100",
                ),
                ReservaGPU(
                    id="d7",
                    nome="Regressão de Modelos",
                    equipe="MLOps",
                    inicio=20,
                    fim=24,
                    valor=750,
                    gpu_tipo="NVIDIA A100",
                ),
            ],
        ),
    ]
