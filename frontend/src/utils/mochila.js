// Mochila 0/1 no navegador, só para a demonstração da página inicial
// e para reconstruir o caminho sobre a tabela que o backend devolve.

export function preencherMochila(itens, capacidade) {
  const dp = [Array(capacidade + 1).fill(0)]
  itens.forEach((item, k) => {
    const anterior = dp[k]
    dp.push(anterior.map((sem, w) => (item.custo <= w ? Math.max(sem, item.valor + anterior[w - item.custo]) : sem)))
  })
  return dp
}

// Volta da última linha até a primeira: onde o valor muda, o item entrou.
// Devolve as células visitadas [linha, capacidade] e os índices escolhidos.
export function reconstruirMochila(dp, itens, capacidade) {
  const caminho = []
  const escolhidos = new Set()
  if (!dp?.length || dp.length !== itens.length + 1) {
    return { caminho, escolhidos }
  }
  let w = capacidade
  for (let i = itens.length; i >= 1; i--) {
    caminho.push([i, w])
    const atual = dp[i]?.[w]
    const anterior = dp[i - 1]?.[w]
    if (itens[i - 1].custo <= w && atual != null && anterior != null && atual !== anterior) {
      escolhidos.add(i - 1)
      w -= itens[i - 1].custo
    }
  }
  caminho.push([0, w])
  return { caminho, escolhidos }
}

export function mdc(a, b) {
  return b ? mdc(b, a % b) : a
}
