// Stops the coding agent from running Python or pip directly, because Python always goes through uv here.
// It catches the usual ways to run them, not every possible one. Text that only names them is fine.
import { json } from "node:stream/consumers";

const python = /^(?:py|(?:python|pip)[\d.]*)$/i;
const shells = ["bash", "sh", "zsh"];
const keywords = ["!", "{", "if", "then", "elif", "else", "while", "until", "do", "time"];

// Programs that run the one named after them, each with its options that take the next word as their value
const wrappers = new Map([
  ["env", ["-C", "-u"]],
  ["exec", ["-a"]],
  ["nice", ["-n"]],
  ["nohup", []],
  ["sudo", ["-g", "-u"]],
  ["timeout", ["-k", "-s"]],
  ["xargs", ["-a", "-d", "-E", "-I", "-L", "-n", "-P", "-s"]],
]);
const optionVariableOrTime = /^-|^\w+=|^[\d.]+[smhd]?$/;

const heredocBody = /(?<!<)(<<-?[ \t]*\\?(['"]?)([\w.-]+)\2.*)\n(?:[^]*?\n)?\t*\3(?=\n|$)/g;
// A backtick at the end of a line continues it in PowerShell
const blankOrComment = /[^\S\n]+|[\\`]\r?\n|#.*/y;
const separator = /[;&|)\n]/y;
const redirect = /[<>]+&?[^\S\n]*/y;
const singleQuoted = /'[^']*'/y;
const plainCharacter = /\\[^]|[^\s"`;&|()<>]/y;
const doubleQuote = /"/y;
const backtick = /`/y;
const substitution = /\$\(/y;
const openBracket = /\(/y;
const closeBracket = /\)/y;

/** Splits a script into commands, each a list of words without their quotes. Includes the commands in $(...). */
function parse(script) {
  const commands = [];
  let position = 0;

  function take(pattern) {
    pattern.lastIndex = position;
    const [text] = pattern.exec(script) ?? [];
    position += text?.length ?? 0;
    return text;
  }

  function readCommands(end) {
    let words = [];
    const finishCommand = () => {
      commands.push(words);
      words = [];
    };
    while (position < script.length && !take(end)) {
      if (take(blankOrComment)) continue;
      if (take(separator)) finishCommand();
      else if (take(openBracket)) {
        finishCommand();
        readCommands(closeBracket);
      } else if (take(backtick)) readCommands(backtick);
      else if (take(redirect)) readWord();
      else words.push(readWord());
    }
    finishCommand();
  }

  function readWord() {
    let word = "";
    for (;;) {
      const quoted = take(singleQuoted);
      if (quoted) word += quoted.slice(1, -1);
      else if (take(doubleQuote)) word += readDoubleQuoted();
      else if (take(substitution)) readCommands(closeBracket);
      else {
        const character = take(plainCharacter);
        if (!character) return word;
        word += character;
      }
    }
  }

  function readDoubleQuoted() {
    let text = "";
    while (position < script.length && !take(doubleQuote)) {
      if (take(substitution)) readCommands(closeBracket);
      else if (take(backtick)) readCommands(backtick);
      else text += take(/\\[^]|[^]/y);
    }
    return text;
  }

  while (position < script.length) readCommands(closeBracket);
  return commands;
}

/** The program's name without its folder, on any system. */
const programName = (word) =>
  word
    .split(/[\\/]/)
    .at(-1)
    .replace(/\.exe$/i, "");

/** Takes off what comes before the program, such as `then DEBUG=1 timeout 60`. */
function withoutPrefixes(words) {
  let optionsWithValue = [];
  let start = 0;
  for (; start < words.length; start++) {
    const word = words[start];
    const name = programName(word);
    if (optionsWithValue.includes(word)) start++;
    else if (wrappers.has(name)) optionsWithValue = wrappers.get(name);
    else if (!keywords.includes(name) && !optionVariableOrTime.test(word)) break;
  }
  return words.slice(start);
}

function runsPython(script) {
  return parse(script.replace(heredocBody, "$1")).some((words) => {
    const [program = "", ...args] = withoutPrefixes(words);
    const name = programName(program);
    if (!shells.includes(name)) return python.test(name);
    const scriptOption = args.findIndex((arg) => /^-\w*c$/.test(arg));
    return scriptOption >= 0 && runsPython(args[scriptOption + 1] ?? "");
  });
}

const { tool_input: toolInput } = await json(process.stdin);

if (runsPython(toolInput.command ?? "")) {
  console.error(
    "Blocked: run Python with `uv run python`, and add packages with `uv add`. For a script that isn't part of this repo, use `uv run --no-project python`. To change a file, use your editing tool.",
  );
  process.exit(2);
}
