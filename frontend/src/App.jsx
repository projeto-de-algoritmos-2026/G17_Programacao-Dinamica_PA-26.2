import { Route, Routes } from 'react-router-dom'

import Cabecalho from './componentes/Cabecalho.jsx'
import Rodape from './componentes/Rodape.jsx'
import NaoEncontrada from './paginas/NaoEncontrada.jsx'
import { rotas } from './rotas.jsx'

export default function App() {
  return (
    <div className="app">
      <Cabecalho />
      <main className="conteudo">
        <Routes>
          {rotas.map((rota) => (
            <Route key={rota.caminho} path={rota.caminho} element={rota.elemento} />
          ))}
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>
      <Rodape />
    </div>
  )
}
