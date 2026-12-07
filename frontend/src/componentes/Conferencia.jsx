import { formatarReais } from '../utils/formatar.js'
import Aviso from './Aviso.jsx'

// Confere se as versões iterativa e memoizada da PD deram o mesmo valor.
export default function Conferencia({ consistencia }) {
  return consistencia.valores_iguais ? (
    <p className="conferencia">
      As versões iterativa e memoizada chegaram ao mesmo valor, {formatarReais(consistencia.valor_iterativo)}.
    </p>
  ) : (
    <Aviso>
      As versões iterativa ({formatarReais(consistencia.valor_iterativo)}) e memoizada (
      {formatarReais(consistencia.valor_memoizado)}) divergiram.
    </Aviso>
  )
}
