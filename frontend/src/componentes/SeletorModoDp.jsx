import { formatarPercentual, formatarReais } from '../utils/formatar.js'
import Aviso from './Aviso.jsx'

const inteiro = new Intl.NumberFormat('pt-BR')

function formatarMs(ms) {
  if (ms === null || ms === undefined) return '—'
  if (ms < 0.001) return '< 0,001 ms'
  return `${ms.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} ms`
}

export default function SeletorModoDp({ valor, aoMudar, consistencia = null }) {
  return (
    <label className="campo">
      <span className="campo-rotulo">Programação dinâmica</span>
      <select value={valor} onChange={(e) => aoMudar(e.target.value)}>
        <option value="iterativo">Iterativa (de baixo para cima)</option>
        <option value="memoizado">Memoizada (de cima para baixo)</option>
      </select>
      {consistencia && (
        <span className={`campo-ajuda ${consistencia.valores_iguais ? 'cor-pd' : 'cor-erro'}`}>
          {consistencia.valores_iguais
            ? `Ótimo equivalente: ${formatarReais(consistencia.valor_iterativo)} nos dois modos`
            : 'Os dois modos divergiram no valor ótimo'}
        </span>
      )}
    </label>
  )
}

export function ComparadorModoDp({ consistencia, modoAtivo, aoSelecionar, carregando = false }) {
  if (!consistencia) return null

  const modos = [
    {
      chave: 'iterativo',
      titulo: 'Iterativa (Bottom-Up)',
      valor: consistencia.valor_iterativo,
      metricas: consistencia.metricas_iterativo,
      detalheOperacao: 'Tabela preenchida por completo',
    },
    {
      chave: 'memoizado',
      titulo: 'Memoizada (Top-Down)',
      valor: consistencia.valor_memoizado,
      metricas: consistencia.metricas_memoizado,
      detalheOperacao: (m) => `${inteiro.format(m.chamadas_recursivas)} chamadas recursivas`,
    },
  ]

  return (
    <section className="comparador-dp" aria-label="Comparador entre programação dinâmica iterativa e memoizada">
      <div className="comparador-topo">
        <h3>Iterativa vs. Memoizada</h3>
        {consistencia.valores_iguais ? (
          <span className="comparador-selo">
            Equivalência confirmada: {formatarReais(consistencia.valor_iterativo)}
          </span>
        ) : (
          <Aviso>
            As versões iterativa ({formatarReais(consistencia.valor_iterativo)}) e memoizada (
            {formatarReais(consistencia.valor_memoizado)}) divergiram.
          </Aviso>
        )}
      </div>

      <div className="comparador-grade">
        {modos.map(({ chave, titulo, valor, metricas, detalheOperacao }) => {
          const ativo = modoAtivo === chave
          const total = metricas?.estados_totais ?? 0
          const calculados = metricas?.estados_calculados ?? 0
          const percentualEstados = total > 0 ? (calculados / total) * 100 : 0
          const operacaoTexto =
            typeof detalheOperacao === 'function' && metricas ? detalheOperacao(metricas) : detalheOperacao

          return (
            <div key={chave} className={`comparador-cartao ${ativo ? 'comparador-ativo' : ''}`}>
              <div className="comparador-cabecalho">
                <h4>{titulo}</h4>
                {ativo ? (
                  <span className="comparador-badge">Exibindo</span>
                ) : (
                  aoSelecionar && (
                    <button
                      type="button"
                      className="botao-texto"
                      onClick={() => aoSelecionar(chave)}
                      disabled={carregando}
                    >
                      Visualizar este modo
                    </button>
                  )
                )}
              </div>

              <dl className="comparador-metricas">
                <div>
                  <dt>Valor ótimo</dt>
                  <dd className="cor-pd">{formatarReais(valor)}</dd>
                </div>
                {metricas && (
                  <>
                    <div>
                      <dt>Estados avaliados</dt>
                      <dd>
                        {inteiro.format(calculados)} / {inteiro.format(total)}{' '}
                        <small>({formatarPercentual(percentualEstados)})</small>
                      </dd>
                    </div>
                    <div>
                      <dt>Execução</dt>
                      <dd>{typeof operacaoTexto === 'string' ? operacaoTexto : '—'}</dd>
                    </div>
                    <div>
                      <dt>Tempo no servidor</dt>
                      <dd>{formatarMs(metricas.tempo_ms)}</dd>
                    </div>
                  </>
                )}
              </dl>
            </div>
          )
        })}
      </div>
    </section>
  )
}
