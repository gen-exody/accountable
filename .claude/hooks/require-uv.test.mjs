// Gives the hook commands as text, the way Claude Code does. None of them is run.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";

const hook = path.join(import.meta.dirname, "require-uv.mjs");

function runHook(command) {
  const input = JSON.stringify({ tool_input: { command } });
  return spawnSync(process.execPath, [hook], { input, encoding: "utf8" });
}

const allowed = {
  "Python through uv": "uv run python x.py",
  "Python through uv, after a wrapper": "timeout 60 uv run python -I -m pytest",
  "pip through uv": "uv pip list",
  "a script for uv in a heredoc": "uv run python - <<'EOF'\nimport sys\npython = 1\nEOF",
  "a search for the words": "git grep -nE 'python|pip |pip3' docs",
  "a search for the word, after a wrapper": "git ls-files | xargs -n 1 grep python",
  "a commit message": 'git commit -m "Drop the old setup (pip is gone)"',
  "a commit message of several lines": 'git commit -m "Use uv\n\npython now goes through it; pip too"',
  "a commit message from a heredoc":
    "git commit -m \"$(cat <<'EOF'\nDon't use pip\n\npython goes through uv (pip too)\nEOF\n)\"",
  "a file written from a heredoc": "cat > notes.md <<'EOF'\npython is run through uv\nEOF",
  "a comment": "ls # don't worry; python isn't run",
  "looking for Python": "command -v python3 || which python",
  "a folder with the name": "ls python && cd pip",
  "a program with a longer name": "python-config --libs; pipx list",
  "no command": undefined,
};

const blocked = {
  "a script": "python x.py",
  "a version": "python3.12 x.py",
  "nothing after it": "python",
  pip: "pip install x",
  "a later command": "cd backend && pip install x",
  "a later line": "cd backend\npython3 x.py",
  "after a pipe": "cat x.py | python3 -",
  "a command after a heredoc": "cat > x.py <<'EOF'\nprint(1)\nEOF\npython3 x.py",
  "a command after a quote": 'echo "it\'s ready"; python3 x.py',
  "a variable first": "DEBUG=1 python3 x.py",
  "a variable with spaces first": 'NAME="a b" python3 x.py',
  "a full path": "/usr/bin/python3 x.py",
  "the virtual environment": ".venv/bin/python x.py",
  "a quoted path": '"/opt/my tools/python3" x.py',
  "a Windows path": '& "C:\\Python312\\python.exe" x.py',
  "a Windows program": "python.exe x.py",
  "the Windows launcher": "py -3 x.py",
  timeout: "timeout 60 python3 x.py",
  "timeout with options": "timeout -s KILL 1.5m python3 x.py",
  env: "/usr/bin/env -u HOME DEBUG=1 python3 x.py",
  sudo: "sudo -u someone python3 x.py",
  xargs: "git ls-files | xargs -I {} python3 {}",
  "two wrappers": "nohup nice -n 10 python3 x.py &",
  "a heredoc": "python3<<'EOF'\nprint(1)\nEOF",
  "a redirect": "python3>out.txt",
  "a redirect first": "< in.txt python3 x.py",
  "an if": "if true; then python x.py; fi",
  "a condition": "if ! python x.py; then ls; fi",
  "a loop": "for f in *.py; do python $f; done",
  "a group": "{ python x.py; }",
  "a subshell": "(python x.py)",
  "a substitution": "echo $(python x.py)",
  "a substitution in quotes": 'echo "found: $(ls "a b" | python x.py)"',
  "a substitution in backticks": "echo `python x.py`",
  "another shell": "bash -lc 'cd backend && python x.py'",
};

describe("the hook that makes Python go through uv", () => {
  for (const [name, command] of Object.entries(allowed)) {
    it(`allows ${name}`, () => {
      const { status, stderr } = runHook(command);
      assert.deepEqual({ status, stderr }, { status: 0, stderr: "" });
    });
  }

  for (const [name, command] of Object.entries(blocked)) {
    it(`blocks ${name}`, () => {
      const { status, stderr } = runHook(command);
      assert.equal(status, 2);
      assert.match(stderr, /uv run python/);
    });
  }
});
