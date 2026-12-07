// Escolhe um dos cenários prontos que vêm do backend.
export default function SeletorCenario({ cenarios, valor, aoMudar }) {
  return (
    <label className="campo">
      <span className="campo-rotulo">Cenário</span>
      <select value={valor} onChange={(e) => aoMudar(e.target.value)}>
        {cenarios.map((cenario) => (
          <option key={cenario.id} value={cenario.id}>
            {cenario.titulo}
            {cenario.destaque_adversarial ? ' · armadilha' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}
