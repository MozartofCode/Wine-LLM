import pytest

import db.remember as remember_module
from db.remember import remember


def test_remembers_until_it_expires(monkeypatch):
    now, calls = [0.0], []
    monkeypatch.setattr(remember_module.time, "monotonic", lambda: now[0])

    @remember(size=10, seconds=60)
    def ask(country, page=1):
        calls.append((country, page))
        return len(calls)

    assert ask(["US"], page=1) == ask(["US"], page=1) == 1
    assert ask(["US"], page=2) == 2 and ask(["France"], page=1) == 3
    now[0] = 61
    assert ask(["US"], page=1) == 4


def test_errors_are_not_remembered_and_size_is_capped():
    calls = []

    @remember(size=2, seconds=60)
    def ask(n):
        calls.append(n)
        if n == 0 and calls.count(0) == 1:
            raise ValueError
        return n

    with pytest.raises(ValueError):
        ask(0)
    assert ask(0) == 0
    ask(1), ask(2), ask(0)  # 0 was pushed out by 1 and 2
    assert calls == [0, 0, 1, 2, 0]
