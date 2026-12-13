"""Keep answers in memory. The catalogue only changes when it is re-imported,
so most database answers are the same for every visitor.

Each server process has its own memory. After running scripts/ingest.py, restart
the API, or wait until the answers expire.
"""
from __future__ import annotations

import functools
import threading
import time
from collections import OrderedDict

HOUR = 3600
DAY = 24 * HOUR


def _hashable(value):
    return tuple(value) if isinstance(value, list) else value


def remember(size: int, seconds: float):
    """Like functools.lru_cache, but answers expire and lists can be arguments.
    Errors are not remembered. Callers share the answer, so they must not change it."""

    def decorate(fn):
        answers: OrderedDict = OrderedDict()
        lock = threading.Lock()

        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            key = (tuple(map(_hashable, args)), tuple(sorted((k, _hashable(v)) for k, v in kwargs.items())))
            with lock:
                hit = answers.get(key)
                if hit and hit[0] > time.monotonic():
                    answers.move_to_end(key)
                    return hit[1]
            answer = fn(*args, **kwargs)  # outside the lock: others shouldn't wait for this
            with lock:
                answers[key] = (time.monotonic() + seconds, answer)
                answers.move_to_end(key)
                while len(answers) > size:
                    answers.popitem(last=False)
            return answer

        wrapper.forget = answers.clear
        return wrapper

    return decorate
