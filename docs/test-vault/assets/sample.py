"""Пример файла для {literalinclude}."""


def greet(name: str) -> str:
    """Возвращает приветствие."""
    return f"привет, {name}"


if __name__ == "__main__":
    print(greet("VaultLine"))
