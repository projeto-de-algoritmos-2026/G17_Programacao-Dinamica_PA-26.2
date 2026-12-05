import Inicio from './paginas/Inicio.jsx'
import Orcamento from './paginas/Orcamento.jsx'
import ReservasGPU from './paginas/ReservasGPU.jsx'

// Lista única de páginas. Para criar uma página nova:
// 1. crie o arquivo em src/paginas/
// 2. adicione uma linha aqui (menu: true faz ela aparecer no cabeçalho)
// 3. com descricao, ela também ganha um cartão na página inicial
export const rotas = [
  { caminho: '/', titulo: 'Início', elemento: <Inicio />, menu: true },
  {
    caminho: '/orcamento',
    titulo: 'Orçamento',
    elemento: <Orcamento />,
    menu: true,
    descricao: 'Defina o orçamento mensal e a lista de serviços. Veja quais contratar para ter o maior retorno.',
    algoritmo: 'Mochila 0/1',
  },
  {
    caminho: '/reservas-gpu',
    titulo: 'Reservas de GPU',
    elemento: <ReservasGPU />,
    menu: true,
    descricao: 'Equipes pedem a mesma GPU em horários que se cruzam. Veja quais pedidos aceitar no dia.',
    algoritmo: 'Interval Scheduling Ponderado',
  },
]
