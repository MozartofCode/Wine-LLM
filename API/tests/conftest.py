import os

# The clients are created at import time; tests never call the real services.
for name in ("GROQ_API_KEY", "OPENAI_API_KEY", "SUPABASE_KEY"):
    os.environ[name] = "test"
os.environ["SUPABASE_URL"] = "http://localhost"
