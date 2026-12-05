from backend.core.modelos import ReservaGPU, ResultadoInterval


def _ha_conflito(a: ReservaGPU, b: ReservaGPU) -> bool:
    return a.inicio < b.fim and b.inicio < a.fim


def resolver_interval_guloso_termino(reservas: list[ReservaGPU]) -> ResultadoInterval:
    ordenadas = sorted(reservas, key=lambda r: (r.fim, r.inicio, -r.valor, r.id))
    selecionadas: list[ReservaGPU] = []
    passos: list[str] = []
    ultimo_fim: int | None = None

    for reserva in ordenadas:
        if ultimo_fim is None or reserva.inicio >= ultimo_fim:
            selecionadas.append(reserva)
            ultimo_fim = reserva.fim
            passos.append(
                f"Aceita '{reserva.nome}' [{reserva.inicio}, {reserva.fim}] (v={reserva.valor}): "
                f"início {reserva.inicio} >= último término"
            )
        else:
            passos.append(
                f"Rejeitada '{reserva.nome}' [{reserva.inicio}, {reserva.fim}] (v={reserva.valor}): "
                f"conflita com término em {ultimo_fim}"
            )

    return ResultadoInterval(
        algoritmo="interval_guloso_termino",
        reservas_selecionadas=selecionadas,
        valor_total=sum(r.valor for r in selecionadas),
        reservas_ordenadas=ordenadas,
        passos_reconstrucao=passos,
    )


def resolver_interval_guloso_valor(reservas: list[ReservaGPU]) -> ResultadoInterval:
    ordenadas = sorted(reservas, key=lambda r: (-r.valor, r.fim, r.inicio, r.id))
    selecionadas: list[ReservaGPU] = []
    passos: list[str] = []

    for reserva in ordenadas:
        conflitante = next((s for s in selecionadas if _ha_conflito(reserva, s)), None)
        if conflitante is None:
            selecionadas.append(reserva)
            passos.append(
                f"Aceita '{reserva.nome}' [{reserva.inicio}, {reserva.fim}] (v={reserva.valor}): "
                f"sem conflito com selecionadas"
            )
        else:
            passos.append(
                f"Rejeitada '{reserva.nome}' [{reserva.inicio}, {reserva.fim}] (v={reserva.valor}): "
                f"conflita com '{conflitante.nome}' [{conflitante.inicio}, {conflitante.fim}]"
            )

    selecionadas.sort(key=lambda r: (r.inicio, r.fim, r.id))

    return ResultadoInterval(
        algoritmo="interval_guloso_valor",
        reservas_selecionadas=selecionadas,
        valor_total=sum(r.valor for r in selecionadas),
        reservas_ordenadas=ordenadas,
        passos_reconstrucao=passos,
    )
