"""Run with Python Playwright and system Chromium. Uses only a disposable debug host."""

import contextlib, json, os, shutil, socket, subprocess, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(__file__).resolve().parents[1]
PRESETS = [
    dict(name=n, provider=p, model=m, effort=e, speed="")
    for n, p, m, e in [
        ("Smart", "chatgpt", "sol", "medium"),
        ("Light", "chatgpt", "luna", "low"),
        ("Deep", "chatgpt", "astra", "xhigh"),
        ("Code", "other", "sonnet", "high"),
        ("Review", "other", "opus", "high"),
    ]
]
EFFORTS = ["low", "medium", "high", "xhigh", "max"]
MODELS = {
    "chatgpt": [
        dict(
            id=m,
            reasoning_efforts=EFFORTS,
            additional_speed_tiers=["fast", "ultrafast"] if m == "sol" else ["fast"],
        )
        for m in ["sol", "luna", "astra", "terra"]
    ],
    "other": [dict(id=m, reasoning_efforts=EFFORTS) for m in ["sonnet", "opus"]],
}


@contextlib.contextmanager
def host(seed=True):
    with tempfile.TemporaryDirectory() as td:
        home = Path(td)
        cfg = home / "config/term-llm"
        ext = cfg / "extensions/term-simple-models"
        ext.mkdir(parents=True)
        shutil.copytree(SRC / "dist", ext / "dist")
        shutil.copy(SRC / "extension.yaml", ext)
        # Observe the same public snapshot without opening native controls.
        (ext / "dist/fixture.js").write_text(
            "import {activate as start} from './main.js';export function activate(ui){window.readRuntime=ui.runtime.current;start(ui)}"
        )
        manifest = ext / "extension.yaml"
        manifest.write_text(
            manifest.read_text().replace("dist/main.js", "dist/fixture.js")
        )
        shutil.copytree(SRC / "database", ext / "database")
        (cfg / "config.yaml").write_text(
            "default_provider: debug\nproviders:\n  debug:\n    model: fast\n"
        )
        if seed:
            (ext / "dist/defaults.js").write_text(
                "export default " + json.dumps(PRESETS) + ";"
            )
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            port = s.getsockname()[1]
        env = dict(
            HOME=td,
            XDG_CONFIG_HOME=str(home / "config"),
            XDG_DATA_HOME=str(home / "data"),
            XDG_CACHE_HOME=str(home / "cache"),
            PATH=os.environ["PATH"],
            GOMAXPROCS="2",
        )
        url = f"http://127.0.0.1:{port}/ui/"
        approval = subprocess.run(
            [
                "script",
                "-qec",
                "term-llm extensions approve-db term-simple-models",
                "/dev/null",
            ],
            input="y\n",
            text=True,
            capture_output=True,
            cwd=td,
            env=env,
            timeout=10,
        )
        assert "Approved the current" in approval.stdout, approval.stdout
        proc = subprocess.Popen(
            [
                "term-llm",
                "serve",
                "web",
                "--no-auth",
                "--host",
                "127.0.0.1",
                "--no-projects",
                "--port",
                str(port),
                "--extensions",
                "term-simple-models",
                "--csp",
                "enforce",
            ],
            cwd=td,
            env=env,
            stdout=subprocess.DEVNULL,
        )
        try:
            for _ in range(120):
                if proc.poll() != None:
                    raise RuntimeError("fixture exited")
                try:
                    if (
                        urllib.request.urlopen(url + "healthz", timeout=0.5).status
                        == 200
                    ):
                        break
                except OSError:
                    time.sleep(0.08)
            else:
                raise RuntimeError("fixture not ready")
            yield url
        finally:
            proc.terminate()
            proc.wait(timeout=10)


def launch(b, url, width, missing=False, legacy=None):
    ctx = b.new_context(
        viewport={"width": width, "height": 810},
        color_scheme="dark" if width < 500 else "light",
        has_touch=width < 500,
        is_mobile=width < 500,
        service_workers="block",
    )
    p = ctx.new_page()
    p.set_default_timeout(6000)
    errors = []
    requests = []

    def models(route):
        other = "provider=other" in route.request.url
        if other and missing:
            time.sleep(0.2)
        route.fulfill(
            json={
                "data": []
                if other and missing
                else MODELS["other" if other else "chatgpt"]
            }
        )

    p.route(
        "**/v1/providers",
        lambda r: r.fulfill(
            json={
                "data": [
                    dict(
                        name=k,
                        is_default=k == "chatgpt",
                        default_model="terra" if k == "chatgpt" else "sonnet",
                        models=[],
                    )
                    for k in MODELS
                ]
            }
        ),
    )
    p.route("**/v1/models*", models)

    def send(route):
        requests.append(route.request.post_data_json)
        route.fulfill(status=400, json={"error": {"message": "test stops here"}})

    p.route("**/v1/responses*", send)
    p.on("pageerror", lambda e: errors.append(str(e)))
    if legacy is not None:
        p.add_init_script(
            "localStorage.setItem('term-simple-models:v1:/ui',JSON.stringify("
            + json.dumps(legacy)
            + "))"
        )
    p.goto(url, wait_until="domcontentloaded")
    p.locator("[data-chip=model] button").first.click()
    p.locator(".tsm-edit-btn").wait_for()
    p.wait_for_timeout(160)
    return p, ctx, errors, requests


def fields(p):
    return p.evaluate(
        "() => { const {provider,model,effort}=window.readRuntime();return [provider,model,effort]; }"
    )


def choose(p, name):
    p.locator(".tsm-root").get_by_text(name, exact=True).first.click()
    p.locator(".tsm-applying").wait_for(state="detached", timeout=20000)


def open_panel(p):
    p.locator("[data-chip=model] button").first.click()
    p.locator(".tsm-edit-btn").wait_for()


def check(b, url, width):
    p, ctx, errors, requests = launch(b, url, width)
    r = p.locator(".tsm-root")
    assert (
        fields(p) == ["chatgpt", "terra", ""]
        and r.locator(".tsm-preset-item").count() == 5
    )
    assert p.locator(".runtime-mcp-manage").is_visible()
    assert p.locator("dialog[open]").evaluate("el=>el.clientWidth>=el.scrollWidth-1")
    first = r.locator(".tsm-preset-item").first
    first.focus()
    p.keyboard.press("ArrowDown")
    assert fields(p) == ["chatgpt", "terra", ""]
    p.keyboard.press("Enter")
    p.locator(".tsm-applying").wait_for(state="detached", timeout=20000)
    assert fields(p) == ["chatgpt", "luna", "low"]
    choose(p, "Smart")
    assert fields(p) == ["chatgpt", "sol", "medium"]
    choose(p, "Ultrafast")
    assert p.locator(".runtime-speed-badge").get_attribute("data-speed") == "ultrafast"
    choose(p, "Code")
    assert (
        fields(p) == ["other", "sonnet", "high"] and not r.locator(".tsm-speed").count()
    )
    choose(p, "Light")
    assert not p.locator(".runtime-speed-badge").count()
    choose(p, "Fast")
    assert p.locator(".runtime-speed-badge").get_attribute("data-speed") == "priority"
    choose(p, "Full picker")
    assert p.locator("select[aria-label=Provider]").is_visible()
    p.select_option('select[aria-label="Runtime model"]', "terra")
    p.select_option('select[aria-label="Reasoning effort"]', "high")
    p.keyboard.press("Escape")
    open_panel(p)
    assert "terra" in r.locator(".tsm-current-row").inner_text()
    p.keyboard.press("Escape")
    open_panel(p)
    assert fields(p) == ["chatgpt", "terra", "high"]
    choose(p, "max")
    assert fields(p) == ["chatgpt", "terra", "max"]
    r.locator(".tsm-edit-btn").click()
    r.locator("input[type=text]").first.fill("Renamed")
    choose(p, "Save")
    assert r.get_by_text("Renamed", exact=True).count() == 1
    assert fields(p) == ["chatgpt", "terra", "max"]
    choose(p, "Full picker")
    assert not r.locator("input[type=checkbox]").count()
    p.evaluate("""() => {
        localStorage.setItem('term-simple-models:v1:/ui', '{"full":true}');
    }""")
    p.keyboard.press("Escape")
    open_panel(p)
    assert not p.locator("select[aria-label=Provider]").is_visible()
    assert r.get_by_text("Renamed", exact=True).is_visible()
    assert fields(p) == ["chatgpt", "terra", "max"]
    p.keyboard.press("Escape")
    assert not requests
    p.locator("#promptInput").fill("check")
    p.locator("#sendBtn").click()
    for _ in range(50):
        if requests:
            break
        p.wait_for_timeout(100)
    assert len(requests) == 1
    req = requests[0]
    assert [
        req.get(k) for k in ["provider", "model", "reasoning_effort", "service_tier"]
    ] == ["chatgpt", "terra", "max", "priority"], req
    assert not errors, errors
    print(
        "PASS",
        width,
        "native outbound selection, keyboard, provider, tier, edit, temporary full picker",
    )
    ctx.close()


def failure(b, url):
    p, ctx, errors, requests = launch(b, url, 1100, missing=True)
    choose(p, "Smart")
    choose(p, "Ultrafast")
    choose(p, "Review")
    assert (
        fields(p) == ["chatgpt", "sol", "medium"]
        and p.locator(".runtime-speed-badge").get_attribute("data-speed") == "ultrafast"
    )
    assert not p.locator("select[aria-label=Provider]").count()
    assert "Unavailable" in p.locator(".tsm-root").inner_text()
    assert not errors and not requests
    p.wait_for_timeout(100)
    ctx.close()
    print("PASS missing catalog leaves runtime unchanged")


def adaptive(b, url):
    p, ctx, errors, requests = launch(b, url, 1100)
    choose(p, "Smart")
    root = p.locator(".tsm-root")
    rail = root.locator(".tsm-models")
    before = fields(p)
    for width, stacked in [(1100, False), (320, True), (390, False)]:
        p.set_viewport_size({"width": width, "height": 820})
        p.wait_for_timeout(180)
        assert rail.evaluate("el=>el.classList.contains('tsm-stacked')") == stacked
        assert root.locator(".tsm-route").is_visible() != stacked
        assert root.locator(".tsm-preset-meta").first.is_visible() == stacked
        assert rail.evaluate("el=>el.scrollWidth<=el.clientWidth")
        assert fields(p) == before
    root.locator(".tsm-edit-btn").click()
    root.locator("input[type=text]").first.fill("Longer model shortcut")
    choose(p, "Save")
    root.locator(".tsm-stacked").wait_for()
    assert fields(p) == before
    assert root.locator(".tsm-preset-name").first.evaluate(
        "e=>e.scrollWidth<=e.clientWidth"
    )
    choose(p, "Light")
    assert fields(p) == ["chatgpt", "luna", "low"]
    p.locator(".runtime-mcp-manage").click()
    p.locator("dialog.chip-popover-runtime").wait_for(state="detached")
    assert not errors and not requests
    ctx.close()
    print("PASS adaptive resize, long names, selection and native MCP click")


def visibility_switches(b, url):
    p, ctx, errors, requests = launch(b, url, 1100)
    choose(p, "Smart")
    root = p.locator(".tsm-root")
    root.locator(".tsm-edit-btn").click()
    for width, height in [(1100, 700), (390, 670), (320, 540)]:
        p.set_viewport_size({"width": width, "height": height})
        p.wait_for_timeout(135)
        switches = root.get_by_role("switch")
        boxes = [btn.bounding_box() for btn in switches.all()]
        assert len(boxes) == 3 and len({round(box["y"]) for box in boxes}) == 1, boxes
        footer = root.locator(".tsm-settings-bar").bounding_box()
        assert all(
            box["y"] >= 0 and box["y"] + box["height"] <= footer["y"] for box in boxes
        )
        assert not root.locator(".tsm-add-btn").count()
    root.get_by_role("switch", name="Speed").click()
    choose(p, "Save")
    assert not root.locator(".tsm-speed").count()
    root.locator(".tsm-edit-btn").click()
    root.get_by_role("switch", name="Speed").click()
    choose(p, "Save")
    assert root.locator(".tsm-speed").is_visible()
    assert fields(p) == ["chatgpt", "sol", "medium"] and not errors and not requests
    ctx.close()
    print("PASS visible switch row, hide/restore speed without changing runtime")


def drag_selection(b, url):
    p, ctx, errors, requests = launch(b, url, 1240)
    d = p.locator("dialog.chip-popover-runtime")
    p.locator(".tsm-edit-btn").click()
    field = p.locator(".tsm-input").first
    field.fill("Highlight me")
    f, box = field.bounding_box(), d.bounding_box()
    outside = box["x"] - 18, f["y"] + 18
    p.mouse.move(f["x"] + f["width"] - 8, outside[1])
    p.mouse.down()
    p.mouse.move(*outside, steps=12)
    p.mouse.up()
    assert d.is_visible(), "releasing a text selection outside dismissed the dialog"
    assert (
        field.evaluate("e=>e.value.slice(e.selectionStart,e.selectionEnd)")
        == "Highlight me"
    )
    assert fields(p) == ["chatgpt", "terra", ""]
    p.mouse.click(*outside)
    d.wait_for(state="detached")
    open_panel(p)
    p.locator(".tsm-edit-btn").click()
    field.focus()
    p.keyboard.press("Escape")
    p.locator(".tsm-edit-btn").wait_for()
    p.keyboard.press("Escape")
    d.wait_for(state="detached")
    assert not errors and not requests
    ctx.close()
    print("PASS drag across backdrop, actual outside click and Escape")


def guards(b, url):
    p, ctx, errors, requests = launch(b, url, 1100)
    assert not p.locator("select[aria-label=Provider]").count()
    before = fields(p)
    for _ in range(3):
        choose(p, "Full picker")
        assert not p.locator(".tsm-root").count()
        assert p.locator("select[aria-label=Provider]").is_visible()
        p.keyboard.press("Escape")
        open_panel(p)
        assert p.locator(".tsm-root").count() == 1 and fields(p) == before
    assert not errors and not requests
    ctx.close()
    print("PASS public picker teardown and native fallback")


def existing_sessions(p, url):
    rows = [
        dict(
            id=f"s{i}",
            number=i,
            title=t,
            short_title=t,
            model=m,
            active_model=m,
            active_provider="chatgpt",
            provider_key="chatgpt",
            reasoning_effort="medium",
            active_effort="medium",
            mode="chat",
            origin="web",
            created_at=1700000000000 + i,
            last_message_at=1700000000000 + i,
            message_count=2,
            last_response_id=f"r{i}",
        )
        for i, t, m in [
            (1, "Chat A", "sol"),
            (2, "Chat B", "luna-medium"),
            (3, "Chat C", "retired"),
        ]
    ]

    def sessions(route):
        for row in rows:
            if (
                "selected_only=1" in route.request.url
                and "selected_session=" + row["id"] in route.request.url
            ):
                return route.fulfill(
                    json={
                        "selected_session": row,
                        "selected_transcript": {"bodies": {"rev": 1, "messages": []}},
                    }
                )
            if "/" + row["id"] in route.request.url:
                return route.fulfill(json={**row, "session": row, "messages": []})
        route.fulfill(json={"sessions": rows, "data": rows})

    p.route("**/v1/sessions**", sessions)
    p.goto(url)
    p.wait_for_timeout(500)


def suffix(b, url):
    p, ctx, errors, requests = launch(b, url, 1100)
    existing_sessions(p, url)
    for title in ["Chat A", "Chat B", "Chat C"]:
        p.locator("#sidebar").get_by_text(title, exact=True).first.click()
        p.wait_for_timeout(350)
        open_panel(p)
        assert p.locator(".tsm-preset-item").first.is_enabled()
        if title == "Chat C":
            assert p.locator(".tsm-preset-item:disabled").count() == 2
            choose(p, "Deep")
            assert fields(p) == ["chatgpt", "astra", "xhigh"]
        p.keyboard.press("Escape")
    assert not requests and not errors
    ctx.close()
    print("PASS resumed, suffixed and retired models")


def slow(b, url):
    p, ctx, errors, requests = launch(b, url, 1100)
    held = []
    choose(p, "Smart")
    p.route("**/v1/models?provider=other", lambda route: held.append(route))
    p.locator(".tsm-root").get_by_text("Code", exact=True).click()
    p.wait_for_timeout(200)
    p.keyboard.press("Escape")
    assert len(held) == 1 and not p.locator(".tsm-root").count()
    assert fields(p) == ["chatgpt", "sol", "medium"]
    held[0].fulfill(json={"data": MODELS["other"]})
    open_panel(p)
    p.get_by_text("Code", exact=True).first.wait_for()
    assert fields(p) == ["other", "sonnet", "high"]
    assert not errors and not requests
    p.wait_for_timeout(100)
    ctx.close()
    print("PASS pending discovery survives closing the picker")


def active(b, url):
    p, ctx, errors, requests = launch(b, url, 1100)
    held = []
    posts = []
    existing_sessions(p, url)
    p.locator("#sidebar").get_by_text("Chat A", exact=True).first.click()
    p.wait_for_timeout(350)
    p.route("**/runtime/effort", lambda r: r.fulfill(json={"status": "queued"}))
    p.unroute("**/v1/responses*")
    p.route("**/v1/responses*", lambda route: held.append(route))
    p.on(
        "request",
        lambda r: (
            posts.append(r.post_data_json)
            if r.method == "POST" and "runtime" in r.url
            else None
        ),
    )
    p.locator("#promptInput").fill("test")
    p.locator("#sendBtn").click()
    p.wait_for_timeout(500)
    open_panel(p)
    assert (
        len(held) == 1
        and held[0].request.post_data_json["model"] == "sol"
        and p.locator(".tsm-preset-item:disabled").count() == 5
    )
    assert p.locator(".tsm-speed button:disabled").count() == 3
    choose(p, "max")
    p.wait_for_timeout(250)
    assert len(posts) == 1 and posts[0]["reasoning_effort"] == "max", posts
    held[0].fulfill(status=400, json={"error": {"message": "end fixture"}})
    p.wait_for_timeout(180)
    assert not errors
    ctx.close()
    print("PASS active response lock and single effort update")


def first_use(b, url):
    p, ctx, errors, requests = launch(b, url, 1100)
    root = p.locator(".tsm-root")
    assert not root.locator(".tsm-preset-item").count()
    choose(p, "Full picker")
    p.locator("select[aria-label=Provider]").select_option("chatgpt")
    p.locator('select[aria-label="Runtime model"]').select_option("sol")
    p.keyboard.press("Escape")
    open_panel(p)
    choose(p, "Add current")
    root.locator(".tsm-input").first.fill("Daily")
    choose(p, "Save")
    root.get_by_text("Daily", exact=True).first.wait_for()
    assert not requests and not errors
    ctx.close()
    print("PASS empty install and first shortcut")


def shared(b, url):
    legacy = dict(
        names=True,
        speed=True,
        effort=True,
        presets=[dict(PRESETS[0], name="Imported"), *PRESETS[1:]],
    )
    a, ca, ea, ra = launch(b, url, 1100, legacy=legacy)
    a.get_by_text("Imported", exact=True).first.wait_for()
    phone, cp, ep, rp = launch(b, url, 390, legacy=dict(legacy, presets=[]))
    phone.get_by_text("Imported", exact=True).first.wait_for()
    for name in ["Synced", "Latest"]:
        a.locator(".tsm-edit-btn").click()
        a.locator(".tsm-input").first.fill(name)
        choose(a, "Save")
        if name == "Synced":
            phone.get_by_text(name, exact=True).first.wait_for()
            phone.locator(".tsm-edit-btn").click()
            phone.locator(".tsm-input").first.fill("Stale")
    assert phone.locator(".tsm-input").first.input_value() == "Stale"
    choose(phone, "Save")
    phone.get_by_text("Shortcuts changed elsewhere. Not saved.", exact=True).wait_for()
    phone.get_by_text("Latest", exact=True).first.wait_for()
    assert not ea + ep + ra + rp
    ca.close()
    cp.close()
    p, c, e, r = launch(b, url, 390)
    p.get_by_text("Latest", exact=True).first.wait_for()
    assert not e + r
    c.close()
    print(
        "PASS legacy import, live two-device sync, stale save rejection and fresh browser"
    )


if __name__ == "__main__":
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which("chromium"))
        with host(seed=False) as url:
            first_use(b, url)
        with host() as url:
            shared(b, url)
        for width in [1240, 390, 320]:
            with host() as url:
                check(b, url, width)
        with host() as url:
            adaptive(b, url)
        with host() as url:
            for test in [
                visibility_switches,
                drag_selection,
                guards,
                suffix,
                slow,
                active,
                failure,
            ]:
                test(b, url)
        b.close()
