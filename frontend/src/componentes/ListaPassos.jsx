// Mostra, passo a passo, como cada algoritmo decidiu.
export default function ListaPassos({ titulo = 'Passo a passo', passos }) {
  if (!passos?.length) return null
  return (
    <details className="passos">
      <summary>
        {titulo} <span className="passos-total">({passos.length})</span>
      </summary>
      <ol>
        {passos.map((passo, i) => (
          <li key={i}>{passo}</li>
        ))}
      </ol>
    </details>
  )
}
