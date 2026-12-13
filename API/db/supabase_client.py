from __future__ import annotations

import os

import httpx
from supabase import Client, ClientOptions, create_client

_client: Client | None = None


def get_supabase_client() -> Client:
    global _client
    if _client is None:
        # The library's default sends everything over one HTTP/2 connection, which
        # breaks when threads share it ("Resource temporarily unavailable"). With
        # HTTP/1.1 every request in progress gets a connection of its own.
        http = httpx.Client(
            http2=False,
            timeout=30,
            follow_redirects=True,
            limits=httpx.Limits(max_connections=50, max_keepalive_connections=20, keepalive_expiry=60),
        )
        _client = create_client(
            os.environ["SUPABASE_URL"], os.environ["SUPABASE_KEY"], options=ClientOptions(httpx_client=http)
        )
    return _client
