export default function SeletorModoDp({ valor, aoMudar }) {
  return (
    <label className="campo">
      <span className="campo-rotulo">Programação dinâmica</span>
      <select value={valor} onChange={(e) => aoMudar(e.target.value)}>
        <option value="iterativo">Iterativa (de baixo para cima)</option>
        <option value="memoizado">Memoizada (de cima para baixo)</option>
      </select>
    </label>
  )
}
