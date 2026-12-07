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
    descricao: 'Diga quanto pode gastar por mês e quais serviços quer colocar no ar. Veja quais valem a pena.',
    algoritmo: 'Mochila 0/1',
  },
  {
    caminho: '/reservas-gpu',
    titulo: 'Reservas de GPU',
    elemento: <ReservasGPU />,
    menu: true,
    descricao: 'Vários grupos pedem a GPU do laboratório em horários que se cruzam. Veja quais pedidos aceitar.',
    algoritmo: 'Escalonamento de intervalos com peso',
  },
]
