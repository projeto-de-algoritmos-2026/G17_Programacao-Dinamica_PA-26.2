// Formatação padrão do projeto: dinheiro em R$ e horas do dia.

const reais = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

export function formatarReais(valor) {
  return reais.format(valor ?? 0)
}

export function formatarPercentual(valor) {
  return `${(valor ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}

export function formatarHora(hora) {
  return `${String(hora).padStart(2, '0')}h`
}

export function paraInteiro(texto) {
  const numero = parseInt(texto, 10)
  return Number.isNaN(numero) ? 0 : numero
}
