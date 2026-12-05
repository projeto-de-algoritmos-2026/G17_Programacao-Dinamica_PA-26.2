import Inicio from './paginas/Inicio.jsx'

// Lista única de páginas. Para criar uma página nova:
// 1. crie o arquivo em src/paginas/
// 2. adicione uma linha aqui (menu: true faz ela aparecer no cabeçalho)
// 3. com descricao, ela também ganha um cartão na página inicial
export const rotas = [
  { caminho: '/', titulo: 'Início', elemento: <Inicio />, menu: true },
]
