"""Exercise the built extension on isolated Web and Jobs servers, never a configured host."""

import json
import os
import secrets
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

EXTENSION = Path(__file__).resolve().parents[1]
TERM = shutil.which(os.environ.get("TERM_LLM_BIN", "term-llm"))


@contextmanager
def serve(root, kind, *args, **settings):
    home = root / kind
    home.mkdir()
    token = secrets.token_hex(24)
    env = dict(
        HOME=str(home),
        PATH=os.environ["PATH"],
        TERM="dumb",
        TERM_LLM_SERVE_TOKEN=token,
        TERM_LLM_OFFLINE="1",
        **settings,
    )
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    cmd = [
        TERM,
        "serve",
        kind,
        "--host",
        "127.0.0.1",
        "--port",
        str(port),
        "--auth",
        "bearer",
        "-p",
        "debug:fast",
        *args,
    ]
    with (home / "log").open("w") as log:
        server = subprocess.Popen(cmd, cwd=home, env=env, stdout=log, stderr=log)
        try:
            for _ in range(150):
                if server.poll() is not None:
                    raise RuntimeError(f"{kind} exited before startup")
                try:
                    with socket.create_connection(("127.0.0.1", port), 0.2):
                        break
                except OSError:
                    time.sleep(0.05)
            else:
                raise TimeoutError(kind)
            yield f"http://127.0.0.1:{port}/", token
        finally:
            server.terminate()
            try:
                server.wait(5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()


def fixtures(api, root):
    def create(name, trigger="manual", config=None, labels=None):
        return api(
            "jobs",
            {
                "name": name,
                "enabled": True,
                "runner_type": "program",
                "runner_config": {
                    "command": shutil.which("printf"),
                    "args": ["checked"],
                    "env": ["FIXTURE=hidden-env"],
                },
                "trigger_type": trigger,
                "trigger_config": config or {},
                "labels": labels or {},
            },
        )["id"]

    report = create("report", "cron", {"expression": "0 0 1 1 *", "timezone": "UTC"})
    create("one-off", "once", {"run_at": "2090-01-01T00:00:00Z"})
    create("reusable")
    create("assignment", labels={"term_llm_queue_agent": "ephemeral", "extra": True})
    create("delegated", labels={"hub_delegation": {"id": "example"}})
    api(
        "jobs",
        {
            "name": "demo-agent",
            "enabled": False,
            "runner_type": "llm",
            "trigger_type": "manual",
            "runner_config": {
                "agent_name": "reviewer",
                "cwd": str(root),
                "instructions": "Summarize <script> text. password=fixture-hidden",
            },
        },
    )
    return report


def exercise(ctx, web, token, api, report, mobile, zone):
    writes, definitions, errors = [], [], []

    def route(rt):
        req = rt.request
        if (
            not req.url.startswith(web)
            or req.resource_type == "eventsource"
            or "text/event-stream" in req.headers.get("accept", "")
        ):
            return rt.abort()
        if "op=definition" in req.url:
            definitions.append(req.url)
        if req.method != "GET":
            if req.url != web + "admin/jobs/control":
                return rt.abort()
            writes.append(req.post_data_json)
        return rt.continue_(headers={**req.headers, "Authorization": "Bearer " + token})

    ctx.route("**/*", route)
    ctx.route_web_socket("**/*", lambda ws: ws.close())
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(web + "?new=1&jobs=report", wait_until="domcontentloaded")
    win = page.locator("dialog#termJobsWindow")

    def button(name):
        return win.get_by_role("button", name=name, exact=True)

    def select(name):
        if mobile:
            button("Inbox").last.click()
        win.get_by_role("searchbox").fill(name)
        win.locator(".entry").filter(has_text=name).first.click()
        expect(win.locator("h1")).to_have_text(name)

    def confirm(name):
        button(name).click()
        button("Confirm " + name.lower()).click()

    expect(button("Pause")).to_be_visible()
    button("Schedule").click()
    expect(win.get_by_text(zone, exact=True)).to_be_visible()
    assert not definitions
    button("Definition").click()
    preview = win.locator(".definition")
    expect(preview).to_contain_text("checked")
    assert "hidden-env" not in preview.inner_text() and len(definitions) == 1
    assert win.locator(".tabs").evaluate("el => el.scrollWidth <= el.clientWidth")
    button("Pause").click()
    button("Cancel").click()
    assert not writes
    confirm("Pause")
    expect(button("Resume")).to_be_visible()
    assert not api("jobs/" + report)["enabled"]
    confirm("Resume")
    expect(button("Run now")).to_be_visible()
    after = api("jobs/" + report)
    assert after["enabled"]
    before = api("runs?job_id=" + report)["total"]
    confirm("Run now")
    expect(win.locator(".output pre")).to_contain_text("checked", timeout=10000)
    assert api("jobs/" + report)["next_run_at"] == after["next_run_at"]
    assert api("runs?job_id=" + report)["total"] == before + 1
    assert writes == [
        {"op": op, "id": report, "if_name": "report"}
        for op in ("pause", "resume", "run_now")
    ]
    if before:
        button("Compare with last success").click()
        expect(win.locator(".output pre")).to_have_count(2)
    for name in ("one-off", "assignment", "delegated"):
        select(name)
        expect(win.locator(".controls")).to_have_count(0)
    select("reusable")
    expect(button("Run now")).to_be_visible()
    expect(button("Pause")).to_have_count(0)
    select("demo-agent")
    button("Definition").click()
    expect(preview).to_contain_text("Summarize <script> text.")
    expect(preview.locator("script")).to_have_count(0)
    assert "fixture-hidden" not in preview.inner_text() and len(definitions) == 2
    button("Run grid").click()
    win.locator("button.cell").first.click()
    expect(win.locator(".sheet .output")).to_be_visible()
    page.keyboard.press("Escape")
    button("Today").click()
    expect(win.locator(".hours button")).to_have_count(24)
    button("Back to chat").click()
    expect(win).not_to_be_visible()
    expect(win.locator(".output")).to_have_count(0)
    assert not errors, errors


def main(root):
    target = root / "extensions" / "term-jobs"
    shutil.copytree(EXTENSION / "dist", target / "dist")
    shutil.copyfile(EXTENSION / "extension.yaml", target / "extension.yaml")
    with serve(root, "jobs", "--jobs-workers", "1") as (scheduler, key):

        def api(path, body=None):
            request = urllib.request.Request(
                scheduler + "v2/" + path,
                headers={
                    "Authorization": "Bearer " + key,
                    "Content-Type": "application/json",
                },
                data=json.dumps(body).encode() if body is not None else None,
            )
            with urllib.request.urlopen(request, timeout=5) as response:
                return json.load(response)

        report = fixtures(api, root)
        with (
            serve(
                root,
                "web",
                "--jobs-server",
                scheduler,
                "--base-path",
                "/chat",
                "--extensions",
                "term-jobs",
                "--extensions-dir",
                str(target.parent),
                TERM_LLM_JOBS_TOKEN=key,
            ) as (url, token),
            sync_playwright() as pw,
        ):
            browser = pw.chromium.launch(
                executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium")
            )
            for width, zone in [(1280, "America/New_York"), (390, "Australia/Sydney")]:
                mobile = width < 600
                ctx = browser.new_context(
                    viewport={"width": width, "height": 850},
                    is_mobile=mobile,
                    has_touch=mobile,
                    timezone_id=zone,
                    service_workers="block",
                    color_scheme="dark" if mobile else "light",
                )
                try:
                    exercise(ctx, url + "chat/", token, api, report, mobile, zone)
                    print(f"{width}px {zone}: passed")
                finally:
                    ctx.close()
            browser.close()


if __name__ == "__main__":
    if not __debug__ or not TERM or not shutil.which("printf"):
        raise SystemExit("Requires Python assertions, term-llm and printf")
    with tempfile.TemporaryDirectory() as tmp:
        main(Path(tmp))
