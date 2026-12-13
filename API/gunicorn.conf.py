"""Production server settings: `gunicorn app:app` in this folder picks them up."""
import os

bind = f"0.0.0.0:{os.getenv('PORT', '5001')}"

# One process on purpose: visitor limits, the daily AI budget and remembered answers
# live in its memory. With more, set RATELIMIT_STORAGE_URI to a shared store first.
workers = 1
# 16 requests at a time, as in docs/LOAD_TEST.md (there: 2 processes of 8).
threads = 16
timeout = 60

# No access log: its lines would hold visitors' addresses and what they searched for.
accesslog = None
