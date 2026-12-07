// Todas as chamadas ao backend passam por aqui.

async function requisitar(caminho, opcoes = {}) {
  let resposta
  try {
    resposta = await fetch(caminho, {
      headers: { 'Content-Type': 'application/json' },
      ...opcoes,
    })
  } catch {
    throw new Error('Não foi possível falar com o backend. Ele está rodando? (uvicorn backend.main:app --reload)')
  }

  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) throw new Error(mensagemDeErro(dados, resposta.status))
  return dados
}

function mensagemDeErro(dados, status) {
  if (Array.isArray(dados?.detail)) {
    return dados.detail.map((erro) => `${erro.loc.slice(1).join(' › ')}: ${erro.msg}`).join(' · ')
  }
  if (typeof dados?.detail === 'string') return dados.detail
  if (status >= 500) return 'O backend está rodando, mas não respondeu. Confira se o uvicorn está ativo.'
  return `Erro ${status} ao falar com o backend.`
}

export function buscarPresets({ atualizarPrecos = false } = {}) {
  const query = atualizarPrecos ? '?atualizar_precos=true' : ''
  return requisitar(`/api/presets${query}`)
}

export function otimizarOrcamento(corpo) {
  return requisitar('/api/otimizar-orcamento', { method: 'POST', body: JSON.stringify(corpo) })
}

export function agendarGpus(corpo) {
  return requisitar('/api/agendar-gpus', { method: 'POST', body: JSON.stringify(corpo) })
}
