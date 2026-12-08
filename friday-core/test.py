import json
import subprocess
import time
import urllib.request
import os

CORE_DIR = os.path.dirname(os.path.abspath(__file__))
CALC_PATH = r"D:\Projects\F.R.I.D.A.Y\playground\sample-app\src\calculator.js"
HELEN_URL = "http://localhost:4100"


def post_json(url, payload):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))


def wait_for_helen(timeout=10):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{HELEN_URL}/health", timeout=1) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.25)
    raise RuntimeError("H.E.L.E.N. server failed to start in time")


def run_vision(incident):
    js_code = (
        "import { analyzeIncident } from './vision/locator.js'; "
        "const inc = JSON.parse(process.argv[1]); "
        "console.log(JSON.stringify(analyzeIncident(inc)));"
    )
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", js_code, json.dumps(incident)],
        cwd=CORE_DIR,
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout.strip())


def main():
    helen_proc = subprocess.Popen(
        ["node", "helen/server.js"],
        cwd=CORE_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )

    try:
        wait_for_helen()
        print("[TEST] H.E.L.E.N. online at http://localhost:4100")

        err1 = {
            "project": "sample-app",
            "error": {
                "name": "RangeError",
                "message": "Division by zero",
                "stack": f"RangeError: Division by zero\n    at divide ({CALC_PATH}:12:9)",
            },
        }
        err2 = {
            "project": "sample-app",
            "error": {
                "name": "TypeError",
                "message": "Invalid tax rate",
                "stack": f"TypeError: Invalid tax rate\n    at calculateTax ({CALC_PATH}:18:5)",
            },
        }
        err3 = {
            "project": "sample-app",
            "error": {
                "name": "Error",
                "message": "Deep pipeline failure",
                "stack": (
                    "Error: Deep pipeline failure\n"
                    f"    at divide ({CALC_PATH}:12:9)\n"
                    "    at handleRequest (D:\\app\\routes.js:44:12)\n"
                    "    at startServer (D:\\app\\server.js:19:3)"
                ),
            },
        }

        payloads = [err1, err1, err2, err3]
        unique_incidents = []
        helen_statuses = []

        for idx, p in enumerate(payloads, 1):
            code, res = post_json(f"{HELEN_URL}/ingest", p)
            helen_statuses.append(res["status"])
            print(f"[H.E.L.E.N.] Error #{idx} -> {res['status']} | id={res['incident']['id']} | occ={res['incident']['occurrences']}")
            if res["status"] == "ingested":
                unique_incidents.append(res["incident"])

        assert helen_statuses == ["ingested", "deduplicated", "ingested", "ingested"], f"Unexpected H.E.L.E.N. statuses: {helen_statuses}"
        assert len(unique_incidents) == 3, f"Expected 3 unique incidents, got {len(unique_incidents)}"

        vision_modes = []
        for inc in unique_incidents:
            vres = run_vision(inc)
            vision_modes.append(vres["mode"])
            print(f"[V.I.S.I.O.N.] {vres['incidentId']} -> {vres['mode']} | {vres['reason']}")

        assert vision_modes.count("AUTO_FIX") == 2, f"Expected 2 AUTO_FIX, got {vision_modes}"
        assert vision_modes.count("ADVISORY_ONLY") == 1, f"Expected 1 ADVISORY_ONLY, got {vision_modes}"

        print("\n[PASS] All H.E.L.E.N. (4 errors -> 3 unique) & V.I.S.I.O.N. (2 AUTO_FIX, 1 ADVISORY_ONLY) assertions passed!")

    finally:
        helen_proc.terminate()
        helen_proc.wait(timeout=5)


if __name__ == "__main__":
    main()
