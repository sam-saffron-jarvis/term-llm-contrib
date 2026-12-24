"""Run against an isolated copy of the installed Web host, never a live home."""

import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tmp"
OUT.mkdir(exist_ok=True)
PROMPT = """## Research assistant

Start with the **most interesting finding**, then tell me how much to trust it.

### Before recommending a paper

1. Search the archive with the `papers` skill.
2. Read the full paper, not just the abstract.
3. Compare against the strongest relevant baseline.

### What to send back

Give me a short verdict, one concrete result and a link to the paper.
"""


def seed(tree):
    a = tree / "ada"
    (a / "prompts").mkdir(parents=True)
    (a / "agent.yaml").write_text("""name: ada
description: Find and explain research papers. Keep a reading list and flag results worth a closer look.
# Keep this comment
provider: debug
model: fast
skills: papers
tools:
  enabled: [read_file, glob, grep]
search: true
max_turns: 40
include: [reading-list.md]
""")
    (a / "system.md").write_text(PROMPT)
    (a / "reading-list.md").write_text("Always link the original paper.\n")
    (a / "prompts/example.md").write_text("Example fragment")
    (a / "memory.db").write_text("NEVER READ")
    (a / ".env").write_text("NEVER READ")
    (a / "memory").mkdir()
    (a / "memory/private.md").write_text("NEVER READ")
    for k in ["papers", "news"]:
        d = tree.parent / "skills" / k
        d.mkdir(parents=True)
        (d / "SKILL.md").write_text(f"---\nname: {k}\ndescription: Find {k}\n---\nBody")


@contextmanager
def fixture():
    with tempfile.TemporaryDirectory(dir=OUT) as raw:
        home = Path(raw)
        root = home / "config/term-llm"
        ext = root / "extensions"
        tree = root / "agents"
        ext.mkdir(parents=True)
        seed(tree)
        sibling = ROOT.parent / "term-skills"
        shutil.copytree(sibling / "dist", ext / "term-skills/dist")
        shutil.copyfile(sibling / "extension.yaml", ext / "term-skills/extension.yaml")
        shutil.copytree(ROOT / "dist", ext / "term-agent-studio/dist")
        shutil.copyfile(
            ROOT / "extension.yaml", ext / "term-agent-studio/extension.yaml"
        )
        (ext / "extensions.yaml").write_text(
            "enabled: [term-skills, term-agent-studio]\n"
        )
        (root / "config.yaml").write_text(
            "default_provider: debug\nproviders:\n  debug:\n    model: fast\n    fast_model: fast\nskills:\n  enabled: true\n  auto_invoke: true\n"
        )
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        url = f"http://127.0.0.1:{port}/studio/"
        env = {
            "HOME": raw,
            "XDG_CONFIG_HOME": str(home / "config"),
            "XDG_DATA_HOME": str(home / "data"),
            "XDG_CACHE_HOME": str(home / "cache"),
            "PATH": os.environ["PATH"],
            "TERM_LLM_SKIP_UPDATE_CHECK": "1",
        }
        with (OUT / "web.log").open("w") as log:
            host = subprocess.Popen(
                [
                    os.environ.get("TERM_LLM_BIN", "term-llm"),
                    "serve",
                    "web",
                    "--no-auth",
                    "--host",
                    "127.0.0.1",
                    "--port",
                    str(port),
                    "--no-projects",
                    "--base-path",
                    "/studio",
                ],
                env=env,
                cwd=home,
                stdout=log,
                stderr=subprocess.STDOUT,
            )
            try:
                for _ in range(100):
                    if host.poll() is not None:
                        raise RuntimeError("Test host unavailable")
                    try:
                        with urllib.request.urlopen(url + "healthz", timeout=1):
                            break
                    except OSError:
                        time.sleep(0.1)
                yield url, tree
            finally:
                host.terminate()
                try:
                    host.wait(6)
                except subprocess.TimeoutExpired:
                    host.kill()
                    host.wait()


def page(b, url, phone=False, dark=False):
    ctx = b.new_context(
        viewport={"width": 390, "height": 844}
        if phone
        else {"width": 1380, "height": 860},
        is_mobile=phone,
        has_touch=phone,
        color_scheme="dark" if dark else "light",
        service_workers="block",
    )
    p = ctx.new_page()
    p.set_default_timeout(6000)
    p.errors = []

    def report(err):
        p.errors.append(str(err))
        print("error:", str(err)[:230], flush=True)

    p.on("pageerror", report)
    p.on(
        "console",
        lambda msg: print("console:", msg.text[:210]) if msg.type == "error" else None,
    )
    p.on("dialog", lambda d: (report(d.message), d.dismiss()))
    p.on(
        "response",
        lambda res: (
            print("HTTP", res.status, res.url.split("/")[-1][:64])
            if res.status >= 400
            else None
        ),
    )
    p.goto(url, timeout=12000, wait_until="domcontentloaded")
    return p


def shot(p, name):
    p.wait_for_timeout(250)
    p.screenshot(path=OUT / (name + ".png"), animations="disabled")
    print(
        name,
        p.locator("#termAgentStudioWindow #body").count(),
        "editor active",
        flush=True,
    )


def run(mode):
    if mode == "webkit":
        with fixture() as (url, tree):
            subprocess.run(["node", "test/webkit.cjs", url], timeout=45, check=True)
            assert (
                "Changed from WebKit" in (tree / "my-reviewer/agent.yaml").read_text()
            )
            return
    with fixture() as (url, tree), sync_playwright() as pw:
        mobile = mode == "phone"
        b = pw.chromium.launch(
            executable_path=shutil.which("chromium"), args=["--no-sandbox"]
        )
        p = page(b, url, mobile, mobile)
        w = p.locator("#termAgentStudioWindow")
        L = w.locator
        act = lambda action: L(f'[data-a="{action}"]:visible').first.click()
        view = lambda tab: L(f'.tab[data-v="{tab}"]').click()

        def pick(n):
            if mobile:
                act("toggle")
            L(f'.skill[data-v="{n}"]').click()
            expect(L("#hero h1")).to_have_text(n)

        sent = []

        def inspect(req):
            if req.url.endswith("/admin/agents/files"):
                sent.append(req.post_data_json)

        p.on("request", inspect)
        try:
            if mobile:
                p.locator("#mobileMenuBtn").tap()
            btn = p.locator("#termAgentStudioButton")
            expect(btn).to_be_visible()
            assert btn.evaluate("b=>b.previousElementSibling.id") == "termSkillsButton"
            start_url = p.url
            btn.click()
            expect(L("#hero h1")).to_have_text("ada")
            expect(L(".tiptap")).to_contain_text("Research assistant")
            assert not any(
                "NEVER READ" in str(r)
                or r.get("path", "") in ["memory.db", ".env", "memory"]
                for r in sent
            )
            assert L("#app").evaluate("e=>e.scrollWidth<=e.clientWidth")
            if mobile:
                shot(p, "phone")
                act("files")
                L(".folder").click()
                L('[data-v="prompts/example.md"]').click()
                expect(L(".tiptap")).to_contain_text("Example fragment")
                pick("reviewer")
                act("settings")
                expect(L("#model")).to_be_visible()
                L(".mobtitle .ib").click()
                pick("ada")
                act("home")
                L("#desc").fill("From phone")
                act("save")
                expect(L(".saved")).to_be_visible()
                assert "From phone" in (tree / "ada/agent.yaml").read_text()
                L(".close-skills").tap()
                expect(w).not_to_be_visible()
                expect(p.locator("#mobileMenuBtn")).to_be_visible()
                assert p.url == start_url
                return
            shot(p, "desktop")
            for n in L(".skill").evaluate_all("els => els.map(e=>e.dataset.v)"):
                pick(n)
                expect(L("#status .ok")).to_be_visible()
            pick("reviewer")
            shot(p, "reviewer")
            view("raw")
            expect(L(".cm-content")).to_have_attribute("contenteditable", "false")
            view("editor")
            if mode == "prefs":
                expect(L("#turns")).to_be_enabled()
                L("#turns").fill("73")
                L("#turns").blur()
                L("#model").select_option("custom")
                L("#provider").fill("debug")
                L("#modelId").fill("fast")
                act("ok")
                L("#search").click()
                L('.accessrow[data-v="tools.enabled"]').click()
                L('input[value="spawn_agent"]').check()
                act("ok")
                L('.accessrow[data-v="spawn.allowed_agents"]').click()
                L('input[value="codebase"]').check()
                act("ok")
                L('.accessrow[data-v="mcp"]').click()
                L("#servers").fill("example")
                act("ok")
                view("preview")
                expect(L(".summary")).to_contain_text("Your override")
                shot(p, "preferences")
                act("save")
                expect(L(".saved")).to_be_visible()
                cfg = tree.parent / "config.yaml"
                for word in [
                    "73",
                    "tools_enabled",
                    "spawn_allowed_agents",
                    "codebase",
                    "example",
                    "search: true",
                ]:
                    assert word in cfg.read_text(), word
                assert not (tree / "reviewer").exists()
                act("more")
                act("reload")
                expect(L(".lockedBody")).to_be_visible()
                expect(L("#turns")).to_have_value("73")
                # A second writer wins. Do not silently clear the intervening value.
                cfg.write_text(
                    cfg.read_text().replace("max_turns: 73", "max_turns: 81")
                )
                L("#turns").fill("80")
                act("save")
                expect(L("#dialog")).to_contain_text("Check before retrying")
                expect(L("#turns")).to_have_value("80")
                assert "max_turns: 81" in cfg.read_text()
                L("#dialog [data-a=reload]").click()
                act("ok")
                expect(L("#turns")).to_have_value("81")
                act("resetall")
                act("save")
                expect(L(".saved")).to_be_visible()
                assert (
                    "max_turns:" not in cfg.read_text()
                    and "codebase" not in cfg.read_text()
                )
                assert not (tree / "reviewer").exists()
            else:
                expect(L("#turns")).to_be_disabled()
            L("#hero [data-a=copy]").click()
            act("ok")
            expect(L("#hero h1")).to_have_text("my-reviewer")
            assert not (tree / "my-reviewer").exists()
            L("#desc").fill("Independent review")
            view("raw")
            L('.filesrc[data-v="agent.yaml"]').click()
            expect(L(".cm-content")).to_contain_text("Independent review")
            act("save")
            expect(L(".saved")).to_be_visible()
            assert "Independent review" in (tree / "my-reviewer/agent.yaml").read_text()
            assert not (tree / "reviewer").exists()
            pick("ada")
            view("preview")
            expect(L("#body")).to_contain_text("Always link the original paper.")
            act("try")
            L("#testmsg").fill("hello")
            act("ok")
            expect(L("#dialog")).to_contain_text("hello")
            p.keyboard.press("Escape")
            view("editor")
            L("#desc").fill("Updated description")
            L(".accessrow[data-v=skills]").click()
            L("input[value=news]").check()
            act("ok")
            act("add")
            L("#newfile").fill("evidence.md")
            act("ok")
            L(".tiptap").fill("Compare studies.")
            act("home")
            expect(L("#desc")).to_have_value("Updated description")
            act("diff")
            expect(L("#dialog")).to_contain_text("evidence.md")
            act("ok")
            expect(L(".saved")).to_be_visible()
            assert (tree / "ada/system.md").read_text() == PROMPT
            assert (tree / "ada/evidence.md").read_text().strip() == "Compare studies."
            text = (tree / "ada/agent.yaml").read_text()
            assert "Keep this comment" in text and "papers,news" in text
            request = next(
                r for r in sent if r["op"] == "update" and r["name"] == "ada"
            )
            assert (
                request["if_match"]["agent.yaml"]
                and request["if_match"]["evidence.md"] is None
            )
            assert set(request["files"]) == {"agent.yaml", "evidence.md"}

            def suggestion(route):
                data = json.loads(route.request.post_data_json["input"])
                assert set(data) == {"prompt", "request"}
                route.fulfill(json={"model": "stub", "text": "# Suggested edit"})

            p.route("**/admin/ai/generate", suggestion)
            act("ai")
            L("#request").fill("Improve it")
            act("ok")
            expect(L("#dialog")).to_contain_text("Review suggestion")
            act("ok")
            expect(L(".tiptap")).to_contain_text("Suggested edit")
            assert (tree / "ada/system.md").read_text() == PROMPT
            L(".close-skills").click()
            expect(w).not_to_be_visible()
            assert start_url == p.url
            btn.click()
            expect(L(".tiptap")).to_contain_text("Suggested edit")
            (tree / "ada/system.md").write_text("Changed on disk")
            act("save")
            expect(L("#dialog")).to_contain_text("Check before retrying")
            act("cancel")
            expect(L(".tiptap")).to_contain_text("Suggested edit")
            assert (tree / "ada/system.md").read_text() == "Changed on disk"
            act("new")
            L("#newname").fill("reviewer")
            act("ok")
            expect(L("#msg")).to_contain_text("unique")
            L("#newname").fill("new-agent")
            act("ok")
            L(".tiptap").fill("A fresh agent.")
            act("save")
            expect(L(".saved")).to_be_visible()
            assert "A fresh agent." in (tree / "new-agent/system.md").read_text()
            assert not any(
                r["op"] == "update" and r["name"] == "reviewer" for r in sent
            )
        except Exception:
            shot(p, "error")
            print(L("#body").inner_text()[:250])
            raise
        finally:
            b.close()
            assert not p.errors, p.errors


if __name__ == "__main__":
    run(sys.argv[1])
