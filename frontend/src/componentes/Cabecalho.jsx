import { NavLink } from 'react-router-dom'

import { rotas } from '../rotas.jsx'

export default function Cabecalho() {
  return (
    <header className="cabecalho">
      <div className="cabecalho-interno">
        <NavLink to="/" className="marca" aria-label="CloudPilot, início">
          <svg className="marca-simbolo" viewBox="0 0 12 12" aria-hidden="true">
            {[0, 1, 2].flatMap((l) =>
              [0, 1, 2].map((c) => (
                <rect key={`${l}${c}`} x={c * 4} y={l * 4} width="3.4" height="3.4" className={l === c ? 'marca-caminho' : ''} />
              )),
            )}
          </svg>
          CloudPilot
        </NavLink>
        <nav className="menu">
          {rotas
            .filter((rota) => rota.menu && rota.caminho !== '/')
            .map((rota) => (
              <NavLink key={rota.caminho} to={rota.caminho} end>
                {rota.titulo}
              </NavLink>
            ))}
        </nav>
      </div>
    </header>
  )
}
