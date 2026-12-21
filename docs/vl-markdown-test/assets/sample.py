"""Демонстрационный модуль для проверки {docstring} и {literalinclude}."""

GREETING = "Привет, VL Markdown!"


def hello(name: str) -> str:
    """Возвращает приветствие.

    :param name: имя адресата.
    :return: строка приветствия.
    """
    return f"Привет, {name}!"


class Greeter:
    """Простой класс-приветствие."""

    def greet(self, name: str) -> str:
        """Поздороваться с ``name``."""
        return hello(name)
