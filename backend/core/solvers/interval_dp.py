import time
from bisect import bisect_right

from backend.core.modelos import ReservaGPU, ResultadoInterval


def calcular_predecessores(reservas_ordenadas: list[ReservaGPU]) -> list[int]:
    n = len(reservas_ordenadas)
    fins = [r.fim for r in reservas_ordenadas]
    predecessores = [0] * (n + 1)

    for j in range(1, n + 1):
        inicio_j = reservas_ordenadas[j - 1].inicio
        predecessores[j] = bisect_right(fins, inicio_j, 0, j - 1)

    return predecessores


def _reconstruir_intervalos(
    ordenadas: list[ReservaGPU],
    predecessores: list[int],
    opt: list[int],
) -> tuple[list[ReservaGPU], list[str]]:
    selecionadas: list[ReservaGPU] = []
    passos: list[str] = []
    j = len(ordenadas)

    while j > 0:
        reserva = ordenadas[j - 1]
        pred = predecessores[j]
        com_reserva = reserva.valor + opt[pred]
        sem_reserva = opt[j - 1]

        if com_reserva >= sem_reserva:
            selecionadas.append(reserva)
            passos.append(
                f"Aceita '{reserva.nome}' [{reserva.inicio}, {reserva.fim}] (v={reserva.valor}): "
                f"v + OPT[p({j})={pred}] = {com_reserva} >= OPT[{j - 1}] = {sem_reserva}"
            )
            j = pred
        else:
            passos.append(
                f"Rejeitada '{reserva.nome}' [{reserva.inicio}, {reserva.fim}] (v={reserva.valor}): "
                f"v + OPT[p({j})={pred}] = {com_reserva} < OPT[{j - 1}] = {sem_reserva}"
            )
            j -= 1

    selecionadas.reverse()
    return selecionadas, passos


def resolver_interval_iterativo(reservas: list[ReservaGPU]) -> ResultadoInterval:
    inicio_t = time.perf_counter()
    ordenadas = sorted(reservas, key=lambda r: (r.fim, r.inicio, r.id))
    n = len(ordenadas)
    predecessores = calcular_predecessores(ordenadas)
    opt = [0] * (n + 1)

    for j in range(1, n + 1):
        reserva = ordenadas[j - 1]
        com_reserva = reserva.valor + opt[predecessores[j]]
        sem_reserva = opt[j - 1]
        opt[j] = com_reserva if com_reserva > sem_reserva else sem_reserva

    selecionadas, passos = _reconstruir_intervalos(ordenadas, predecessores, opt)
    tempo_ms = round((time.perf_counter() - inicio_t) * 1000, 3)

    return ResultadoInterval(
        algoritmo="interval_dp_iterativo",
        reservas_selecionadas=selecionadas,
        valor_total=opt[n],
        reservas_ordenadas=ordenadas,
        predecessores=predecessores,
        vetor_opt=opt,
        passos_reconstrucao=passos,
        estados_calculados=n,
        estados_totais=n,
        chamadas_recursivas=0,
        tempo_ms=tempo_ms,
    )


def resolver_interval_memoizado(reservas: list[ReservaGPU]) -> ResultadoInterval:
    inicio_t = time.perf_counter()
    ordenadas = sorted(reservas, key=lambda r: (r.fim, r.inicio, r.id))
    n = len(ordenadas)
    predecessores = calcular_predecessores(ordenadas)
    memo: dict[int, int] = {0: 0}
    chamadas = 0

    def m_compute(j: int) -> int:
        nonlocal chamadas
        chamadas += 1
        if j in memo:
            return memo[j]

        reserva = ordenadas[j - 1]
        com_reserva = reserva.valor + m_compute(predecessores[j])
        sem_reserva = m_compute(j - 1)
        memo[j] = com_reserva if com_reserva > sem_reserva else sem_reserva
        return memo[j]

    valor_otimo = m_compute(n)
    opt = [memo.get(j, 0) for j in range(n + 1)]
    selecionadas, passos = _reconstruir_intervalos(ordenadas, predecessores, opt)
    tempo_ms = round((time.perf_counter() - inicio_t) * 1000, 3)

    return ResultadoInterval(
        algoritmo="interval_dp_memoizado",
        reservas_selecionadas=selecionadas,
        valor_total=valor_otimo,
        reservas_ordenadas=ordenadas,
        predecessores=predecessores,
        vetor_opt=opt,
        passos_reconstrucao=passos,
        estados_calculados=sum(1 for k in memo if k > 0),
        estados_totais=n,
        chamadas_recursivas=chamadas,
        tempo_ms=tempo_ms,
    )
