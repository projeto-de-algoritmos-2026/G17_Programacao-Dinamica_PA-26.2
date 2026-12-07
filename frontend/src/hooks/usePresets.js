import { useEffect, useState } from 'react'

import { buscarPresets } from '../api/cliente.js'

// Busca os cenários prontos uma vez só e reaproveita entre as páginas.
let cache = null
let dadosEmCache = null

export default function usePresets() {
  const [presets, setPresets] = useState(dadosEmCache)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(!dadosEmCache)

  useEffect(() => {
    if (dadosEmCache) {
      setPresets(dadosEmCache)
      setCarregando(false)
      return
    }

    let ativo = true
    setCarregando(true)
    if (!cache) cache = buscarPresets()

    cache
      .then((dados) => {
        dadosEmCache = dados
        if (!ativo) return
        setPresets(dados)
        setErro('')
      })
      .catch((e) => {
        cache = null
        if (!ativo) return
        setErro(e.message)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  return { presets, erro, carregando }
}
