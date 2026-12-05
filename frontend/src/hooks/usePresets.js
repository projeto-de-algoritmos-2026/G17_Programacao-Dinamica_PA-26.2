import { useEffect, useState } from 'react'

import { buscarPresets } from '../api/cliente.js'

// Busca os cenários prontos uma vez só e reaproveita entre as páginas.
let cache = null

export default function usePresets() {
  const [presets, setPresets] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!cache) cache = buscarPresets()
    cache.then(setPresets).catch((e) => {
      cache = null
      setErro(e.message)
    })
  }, [])

  return { presets, erro }
}
