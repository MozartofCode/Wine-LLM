"""Load test the API on this machine with more and more visitors.

    python loadtest/run.py --locust path/to/locust --label first

Needs locust, best in its own virtualenv (pip install locust), and gunicorn
(requirements-dev.txt). The API runs here, but the DATABASE IS THE REAL ONE in
API/.env. Between steps it stops if over 5% of requests failed or the slow end
(p95) passed 10 s. AI keys are replaced by fake ones, so nothing can be spent.
Results go to docs/benchmarks/<label>-load.json.
"""
import argparse
import collections
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:5078"


def ready() -> None:
    for _ in range(60):
        try:
            urllib.request.urlopen(f"{URL}/api/wines/filters", timeout=2).read()
            return
        except OSError:
            time.sleep(0.5)
    sys.exit("the API did not start")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--locust", default="locust")
    parser.add_argument("--label", required=True)
    parser.add_argument("--visitors", type=int, nargs="+", default=[5, 10, 25, 50, 100, 200])
    parser.add_argument("--seconds", type=int, default=90, help="length of each step")
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--threads", type=int, default=8)
    args = parser.parse_args()

    env = {**os.environ, "GROQ_API_KEY": "not-a-key", "OPENAI_API_KEY": "not-a-key", "TRUST_PROXY": "1",
           "OBJC_DISABLE_INITIALIZE_FORK_SAFETY": "YES"}
    steps = []
    with tempfile.TemporaryDirectory() as tmp, open(Path(tmp) / "api.log", "w+") as log:
        server = subprocess.Popen(
            [sys.executable, "-m", "gunicorn", "app:app", "-b", URL.split("//")[1], "-w", str(args.workers),
             "--threads", str(args.threads), "--timeout", "60"], cwd=ROOT, env=env, stdout=log, stderr=log)
        try:
            ready()
            for visitors in args.visitors:
                out = Path(tmp) / "step.json"
                wall, awake = time.time(), time.monotonic()
                log.seek(0, os.SEEK_END)
                seen = log.tell()
                subprocess.run(
                    [args.locust, "-f", str(ROOT / "loadtest/locustfile.py"), "--headless", "-H", URL, "-u", str(visitors),
                     "-r", str(max(2, visitors // 8)), "-t", f"{args.seconds}s", "--reset-stats", "--only-summary"],
                    env={**env, "LOAD_OUT": str(out)}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
                # On macOS the monotonic clock stands still while the computer sleeps.
                if (time.time() - wall) - (time.monotonic() - awake) > 2:
                    sys.exit(f"the computer slept during the {visitors}-visitor step: nothing saved, run it again")
                step = {"visitors": visitors, **json.loads(out.read_text())}
                out.unlink()
                log.seek(seen)
                causes = re.findall(r"^(?:[\w.]+(?:Error|Exception|Timeout|Terminated)\b.*)$", log.read(), re.MULTILINE)
                step["causes_in_api_log"] = dict(collections.Counter(c[:140] for c in causes).most_common(8))
                steps.append(step)
                total = step["all"]
                share = total["failed"] / max(1, total["requests"])
                print(f"{visitors:4} visitors  {step['requests_per_second']:5} req/s  {total}  {step['causes_in_api_log']}", flush=True)
                if share > 0.05 or total["p95"] > 10_000:
                    print("stopping here: too many failures or too slow")
                    break
                time.sleep(10)
        finally:
            server.terminate()
            server.wait(20)
    path = ROOT.parent / "docs" / "benchmarks" / f"{args.label}-load.json"
    path.write_text(json.dumps({"started": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                                "workers": args.workers, "threads": args.threads, "seconds_per_step": args.seconds,
                                "steps": steps}, indent=1) + "\n")
    print(f"saved {path}")


if __name__ == "__main__":
    main()
