from datetime import date


def mes_chave(d: date) -> str:
    return f"{d.year:04d}-{d.month:02d}"


def meses_anteriores(referencia: date, quantidade: int) -> list[str]:
    """Chaves 'AAAA-MM' dos últimos `quantidade` meses, do mais antigo ao atual."""
    ano, mes = referencia.year, referencia.month
    chaves = []
    for _ in range(quantidade):
        chaves.append(f"{ano:04d}-{mes:02d}")
        mes -= 1
        if mes == 0:
            ano, mes = ano - 1, 12
    return list(reversed(chaves))
