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
            titulo="Empresa júnior com R$ 1.000 por mês",
            descricao=(
                "A empresa júnior tem R$ 1.000 por mês para servidores. Os lembretes custam pouco "
                "e rendem muito pelo que custam, então o guloso escolhe eles primeiro e perde a "
                "dupla de projetos que usaria o orçamento inteiro."
            ),
            orcamento=1000,
            destaque_adversarial=True,
            workloads=[
                Workload(
                    id="w1",
                    nome="Lembretes por WhatsApp",
                    instancia="Básico",
                    custo=100,
                    valor=350,
                    categoria="Uso geral",
                    vcpu=2,
                    ram_gb=4,
                ),
                Workload(
                    id="w2",
                    nome="Loja virtual de um cliente",
                    instancia="Rápido",
                    custo=500,
                    valor=1600,
                    categoria="GPU",
                    vcpu=4,
                    ram_gb=16,
                ),
                Workload(
                    id="w3",
                    nome="Agendamento da clínica",
                    instancia="Rápido",
                    custo=500,
                    valor=1600,
                    categoria="Memória",
                    vcpu=4,
                    ram_gb=32,
                ),
                Workload(
                    id="w4",
                    nome="Site da própria empresa",
                    instancia="Padrão",
                    custo=400,
                    valor=900,
                    categoria="Uso geral",
                    vcpu=2,
                    ram_gb=8,
                ),
            ],
        ),
        CenarioOrcamento(
            id="knapsack_finops_realista",
            titulo="Pequena empresa com R$ 5.000 por mês",
            descricao=(
                "Uma loja on-line pequena quer pôr seus sistemas na nuvem gastando até R$ 5.000 "
                "por mês. Cada serviço usa um plano do catálogo, com o preço de tabela."
            ),
            orcamento=5000,
            destaque_adversarial=False,
            workloads=[
                Workload(
                    id="f1",
                    nome="Site e login dos clientes",
                    instancia="Básico",
                    custo=165,
                    valor=520,
                    categoria="Uso geral",
                    vcpu=2,
                    ram_gb=4,
                ),
                Workload(
                    id="f2",
                    nome="Envio de e-mails",
                    instancia="Padrão",
                    custo=385,
                    valor=1150,
                    categoria="Uso geral",
                    vcpu=2,
                    ram_gb=8,
                ),
                Workload(
                    id="f3",
                    nome="Relatórios da noite",
                    instancia="Rápido",
                    custo=682,
                    valor=1850,
                    categoria="Processamento",
                    vcpu=4,
                    ram_gb=8,
                ),
                Workload(
                    id="f4",
                    nome="Recomendações de produtos",
                    instancia="Muita memória",
                    custo=1012,
                    valor=2650,
                    categoria="Memória",
                    vcpu=4,
                    ram_gb=32,
                ),
                Workload(
                    id="f5",
                    nome="Chatbot de atendimento",
                    instancia="Com GPU",
                    custo=4042,
                    valor=10400,
                    categoria="GPU",
                    vcpu=4,
                    ram_gb=16,
                ),
                Workload(
                    id="f6",
                    nome="Painel de vendas",
                    instancia="Muita memória",
                    custo=1012,
                    valor=2600,
                    categoria="Memória",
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
            titulo="GPU do laboratório: um dia disputado",
            descricao=(
                "Cinco grupos pediram horário na GPU do laboratório. Aceitar sempre quem termina "
                "primeiro, ou sempre o pedido que vale mais, deixa a GPU render menos do que podia. "
                "O valor de cada pedido é uma estimativa, em reais, de quanto aquele uso vale."
            ),
            horizonte_fim=24,
            destaque_adversarial=True,
            reservas=[
                ReservaGPU(
                    id="g1",
                    nome="Teste rápido de código",
                    equipe="Iniciação científica",
                    inicio=1,
                    fim=4,
                    valor=200,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="g2",
                    nome="Treinar o modelo do TCC",
                    equipe="TCC de Engenharia de Software",
                    inicio=2,
                    fim=11,
                    valor=1200,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="g3",
                    nome="Reconhecer placas em fotos",
                    equipe="Grupo de visão computacional",
                    inicio=3,
                    fim=7,
                    valor=800,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="g4",
                    nome="Avaliar o modelo da competição",
                    equipe="Liga de inteligência artificial",
                    inicio=8,
                    fim=12,
                    valor=800,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="g5",
                    nome="Legendar videoaulas",
                    equipe="Monitoria de Cálculo 1",
                    inicio=13,
                    fim=16,
                    valor=500,
                    gpu_tipo="GPU do laboratório",
                ),
            ],
        ),
        CenarioGPU(
            id="gpu_cluster_24h",
            titulo="GPU do laboratório: um dia comum",
            descricao=(
                "Pedidos de vários cursos para usar a GPU do laboratório de 0h a 24h. "
                "O valor de cada pedido é uma estimativa, em reais, de quanto aquele uso vale."
            ),
            horizonte_fim=24,
            destaque_adversarial=False,
            reservas=[
                ReservaGPU(
                    id="d1",
                    nome="Transcrever entrevistas",
                    equipe="Mestrado em Educação",
                    inicio=0,
                    fim=5,
                    valor=450,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="d2",
                    nome="Prever evasão de alunos",
                    equipe="Grupo de dados da universidade",
                    inicio=2,
                    fim=9,
                    valor=1100,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="d3",
                    nome="Recomendar livros",
                    equipe="Biblioteca central",
                    inicio=6,
                    fim=11,
                    valor=850,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="d4",
                    nome="Deixar o modelo leve para celular",
                    equipe="App da universidade",
                    inicio=10,
                    fim=15,
                    valor=900,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="d5",
                    nome="Treino longo do doutorado",
                    equipe="Doutorado em Computação",
                    inicio=11,
                    fim=21,
                    valor=1900,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="d6",
                    nome="Corrigir redações",
                    equipe="Cursinho popular",
                    inicio=16,
                    fim=20,
                    valor=950,
                    gpu_tipo="GPU do laboratório",
                ),
                ReservaGPU(
                    id="d7",
                    nome="Testar modelos antes da entrega",
                    equipe="Turma de Aprendizado de Máquina",
                    inicio=20,
                    fim=24,
                    valor=750,
                    gpu_tipo="GPU do laboratório",
                ),
            ],
        ),
    ]
