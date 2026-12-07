import { Link } from 'react-router-dom'

export default function NaoEncontrada() {
  return (
    <div className="pagina nao-encontrada">
      <p className="nao-encontrada-codigo">404</p>
      <h1>Esta página não existe</h1>
      <p>
        <Link to="/">Voltar ao início</Link>
      </p>
    </div>
  )
}
