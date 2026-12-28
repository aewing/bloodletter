#!/usr/bin/env python3
"""Drives the built program through a whole lesson, as an AI app would.

usage: tools/lesson_test.py out/bloodletter
"""

import json
import os
import subprocess
import sys
import tempfile
import threading

META = {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientCapabilities": {},
}

FIXED = """namespace exercise

pub struct Team { pub names: Vec<str> }

pub fn join(mut team: Team, name: str) {
    team.names.push(name.clone())
}
"""

BROKEN = FIXED.replace("name.clone()", "move name")
WRONG = FIXED.replace("name.clone()", '"someone else"')
GREEDY = """namespace exercise

pub struct Team { pub names: Vec<str> }

pub fn join(mut team: Team, name: str) {
    team.names.push(name.clone())
    let i: u64 = 0
    while i < team.names.len() { team.names.push("${team.names[i]}!"); i += 1 }
}
"""
CIRCULAR = FIXED.replace("    team", "    join(mut team, name)\n    team", 1)
ENDLESS = FIXED.replace("    team", "    while true {}\n    team", 1)
READS_FILES = FIXED.replace(
    "    team", '    provide { std.sys.Host } { let _ = std.sys.Fs.read_text("/etc/hostname") ?? "" }\n    team', 1
)


class Client:
    def __init__(self, program, home, cwd=None, **env):
        env = {**os.environ, "BLOODLETTER_HOME": home, **env}
        self.child = subprocess.Popen(
            [program, "mcp"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, env=env, cwd=cwd
        )
        self.last_id = 0

    def send(self, message):
        self.child.stdin.write(json.dumps(message) + "\n")
        self.child.stdin.flush()

    def ask(self, method, params=None, modern=True):
        self.last_id += 1
        params = dict(params or {})
        if modern:
            params["_meta"] = META
        self.send({"jsonrpc": "2.0", "id": self.last_id, "method": method, "params": params})
        answer = json.loads(self.child.stdout.readline())
        assert answer["id"] == self.last_id and answer["jsonrpc"] == "2.0", answer
        return answer

    def call(self, tool, **arguments):
        result = self.ask("tools/call", {"name": tool, "arguments": arguments})["result"]
        assert result["resultType"] == "complete", result
        return result["isError"], result["content"][0]["text"]

    def close(self):
        self.child.stdin.close()
        assert self.child.wait(timeout=10) == 0


def check(name, ok, seen):
    print(("ok   " if ok else "FAIL ") + name)
    if not ok:
        print(seen)
        sys.exit(1)


def size_of(folder):
    return sum(os.lstat(os.path.join(place, name)).st_size for place, _, names in os.walk(folder) for name in names)


def main():
    program = os.path.abspath(sys.argv[1])
    with tempfile.TemporaryDirectory() as home:
        c = Client(program, home)
        found = c.ask("server/discover")["result"]
        check("offers the current protocol", found["supportedVersions"][0] == "2026-07-28", found)
        tools = [t["name"] for t in c.ask("tools/list")["result"]["tools"]]
        check("lists nine tools", len(tools) == 9, tools)

        failed, text = c.call("list_concepts")
        check("starts with the first concept", not failed and "Next: `functions`" in text, text)
        failed, text = c.call("read_manual", topic="ownership")
        check("reads the manual", not failed and len(text) > 1000, text)
        failed, text = c.call("read_manual", topic="--help")
        check("refuses a flag as a topic", failed, text)
        failed, text = c.call("mark_explained", concept="borrow")
        check("notes an explanation", not failed and "Explained" in text, text)
        failed, text = c.call("get_exercise", concept="borrow")
        check("gives an exercise without its solution", "borrow-1" in text and "name.clone()" not in text, text)

        def submit(code, hinted=False):
            return c.call("submit_answer", exercise="borrow-1", code=code, hinted=hinted)

        failed, text = submit(BROKEN)
        check("explains a compile error", "moved_read_param" in text and "Not yet" in text, text)
        failed, text = submit(WRONG)
        check("explains a failed test", "a test fails" in text, text)
        failed, text = submit(ENDLESS)
        check("stops an endless loop", "Not yet" in text and "never ends" in text, text)
        failed, text = submit(CIRCULAR)
        check("stops a function that keeps calling itself", "Not yet" in text and "calls itself" in text, text)
        failed, text = submit(GREEDY)
        check("stops an answer that eats memory", "Not yet" in text and "too much memory" in text, text)
        failed, text = submit(READS_FILES)
        check("refuses code that reads files", "Not yet" in text and "Fs" in text, text)
        failed, text = c.call("try_code", code='namespace exercise\n\npub fn two() -> u64 { 2 }\n\ntest "is two" { assert two() == 2 }\n')
        check("tries code that is no answer", text == "It compiles, and its tests pass.", text)
        failed, text = c.call("try_code", code='namespace exercise\n\npub fn two() -> u64 { "2" }\n')
        check("explains why tried code is refused", "type_mismatch" in text, text)
        failed, text = c.call("list_concepts", subject="ownership")
        check("failed answers record nothing", "Explained, not solved yet" in text, text)
        failed, text = submit(FIXED)
        check("accepts a right answer", text.startswith("Passed") and "next review tomorrow" in text, text)
        c.close()

        c = Client(program, home)
        failed, text = c.call("list_concepts", subject="ownership")
        check("remembers after a restart", "Borrowed parameters. Solved alone" in text, text)
        failed, text = c.call("mark_hinted", exercise="mutate-1")
        check("notes a hint", not failed and "with help" in text, text)
        failed, text = c.call("mark_hinted", exercise="soup-1")
        check("names an unknown exercise", failed and "soup-1" in text, text)
        failed, text = c.call("list_concepts", subject="cooking")
        check("names an unknown subject", failed and "cooking" in text, text)

        new = {
            "concept": "move",
            "title": "Eat the apple",
            "prompt": "Return the apple's weight. The apple is eaten.",
            "error": "use_after_move",
            "starter": "namespace exercise\n\npub struct Apple { pub grams: u64 }\n\npub fn eat(move a: Apple) {}\n\n"
            "pub fn weigh(move a: Apple) -> u64 {\n    eat(move a)\n    a.grams\n}\n",
            "solution": "namespace exercise\n\npub struct Apple { pub grams: u64 }\n\npub fn eat(move a: Apple) {}\n\n"
            "pub fn weigh(move a: Apple) -> u64 {\n    let grams = a.grams\n    eat(move a)\n    grams\n}\n",
            "tests": 'namespace exercise\n\ntest "weighs" { assert weigh(Apple { grams: 90 }) == 90 }\n',
        }
        failed, text = c.call("propose_exercise", **{**new, "starter": new["solution"]})
        check("refuses an exercise with nothing to solve", failed and "already passes" in text, text)
        failed, text = c.call("propose_exercise", **{**new, "error": "live_view"})
        check("refuses an exercise with the wrong error", failed and "use_after_move" in text, text)
        failed, text = c.call("propose_exercise", **new)
        check("saves a sound exercise", not failed and "move-x1" in text, text)
        failed, text = c.call("show_solution", exercise="move-x1")
        check("shows a solution when asked", "let grams" in text, text)
        failed, text = c.call("submit_answer", exercise="move-x1", code=new["solution"], hinted=False)
        check("a copied solution counts as help", "Solved with help" in text, text)

        answer = c.ask("tools/call", {"name": "nope", "arguments": {}})
        check("names an unknown tool", answer["error"]["code"] == -32602, answer)
        c.close()

        c = Client(program, home)
        hello = {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "t", "version": "1"}}
        answer = c.ask("initialize", hello, modern=False)["result"]
        check("still speaks to older apps", answer["protocolVersion"] == "2025-06-18", answer)
        c.send({"jsonrpc": "2.0", "method": "notifications/initialized"})
        answer = c.ask("tools/list", modern=False)["result"]
        check("older apps get the older form", len(answer["tools"]) == 9 and "resultType" not in answer, answer)
        c.close()

        with tempfile.TemporaryDirectory() as project:
            with open(os.path.join(project, "workspace.blood"), "w") as f:
                f.write('Workspace {\n    members: ["pkg/*"]\n    toolchain: "9.9.9"\n}\n')
            c = Client(program, home, cwd=project)
            failed, text = c.call("list_concepts")
            check("ignores the project it was started in", not failed and "`ownership`: Ownership" in text, text)
            c.close()

        with tempfile.TemporaryDirectory() as empty:
            c = Client(program, home, PATH=empty)
            failed, text = c.call("submit_answer", exercise="borrow-1", code=FIXED, hinted=False)
            check("needs no C compiler", text.startswith("Passed"), text)
            c.close()

        path = os.path.join(home, "progress.json")
        with open(path, "w") as f:
            f.write("{ broken")
        c = Client(program, home)
        failed, text = c.call("mark_explained", concept="move")
        with open(path) as f:
            kept = f.read() == "{ broken"
        check("never overwrites a damaged file", failed and "damaged" in text and kept, text)
        c.close()

    with tempfile.TemporaryDirectory() as home:
        halves = (["borrow", "mutate", "move", "clone", "views"], ["returning-views", "elements", "fields", "one-writer", "linear"])
        apps = [Client(program, home) for _ in halves]

        def explain(app, concepts):
            for concept in concepts:
                app.call("mark_explained", concept=concept)

        threads = [threading.Thread(target=explain, args=pair) for pair in zip(apps, halves)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        failed, text = apps[0].call("list_concepts", subject="ownership")
        check("two apps at once lose nothing", text.count("Explained, not solved yet") == 10, text)
        for app in apps:
            app.close()

    # The learner's computer, where nothing is prepared yet.
    with tempfile.TemporaryDirectory() as home, tempfile.TemporaryDirectory() as user:
        # A packaged app has its own compiler and has to find it. Any other finds ours only if told.
        packaged = os.path.join(os.path.dirname(os.path.dirname(os.path.realpath(program))), "lib/bloodletter/blood")
        blood = os.environ.get("BLOODLETTER_BLOOD") or os.path.expanduser("~/.blood/bin/blood")
        c = Client(program, home, HOME=user, **({} if os.path.exists(packaged) else {"BLOODLETTER_BLOOD": blood}))
        failed, text = c.call("submit_answer", exercise="borrow-1", code=WRONG, hinted=False)
        check("prepares a new computer by itself", "a test fails" in text, text)
        before = size_of(user)
        for code in (BROKEN, WRONG, FIXED):
            failed, text = c.call("submit_answer", exercise="borrow-1", code=code, hinted=False)
        check("keeps nothing of an answer", text.startswith("Passed") and size_of(user) - before < 1_000_000, f"{text}\n{size_of(user) - before} bytes more")
        c.close()
    print("the whole lesson works")


if __name__ == "__main__":
    main()
