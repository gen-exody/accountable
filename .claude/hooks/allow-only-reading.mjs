// Lets the reviewer subagent run only shell commands that read. It's turned on in .claude/agents/reviewer.md.
// It allows what it knows is safe and blocks the rest, because there are too many ways for a command to write.
import { json } from "node:stream/consumers";

const plainPrograms = ["cat", "cd", "cut", "diff", "echo", "grep", "head", "ls", "nl", "pwd", "tail", "tr", "wc"];
const gitCommands =
  "blame cat-file describe diff diff-tree for-each-ref grep log ls-files ls-tree merge-base name-rev rev-list rev-parse shortlog show show-ref status".split(
    " ",
  );

// The only characters allowed outside quotes, so that the shell can't turn a word into something else
const word = /(?:'[^']*'|"(?:\\[^]|\$(?=["\s|)])|[^"\\$`])*"|[\w\-./:=,@^~%+*?[\]!]|\\\n)+/y;
const harmlessRedirect = /2>&1(?![^\s;|])|2?> ?\/dev\/null(?![^\s;|])/y;
const separator = /&&|\|\|?|;|\n/y;
const space = /[ \t]+/y;

function unquote(text) {
  return text.replace(/'([^']*)'|"((?:\\[^]|[^"\\])*)"|\\\n/g, (_match, single, double) =>
    double === undefined ? (single ?? "") : double.replace(/\\(?:\n|(["$`\\]))/g, "$1"),
  );
}

/** Splits a script into commands, each a list of words. Gives null if any of it isn't plain enough to be sure of. */
function parse(script) {
  const commands = [[]];
  let position = 0;
  const take = (pattern) => {
    pattern.lastIndex = position;
    const [text] = pattern.exec(script) ?? [];
    position += text?.length ?? 0;
    return text;
  };
  while (position < script.length) {
    if (take(space) || take(harmlessRedirect)) continue;
    if (take(separator)) {
      commands.push([]);
      continue;
    }
    const text = take(word);
    if (!text) return null;
    commands.at(-1).push(unquote(text));
  }
  return commands.filter((words) => words.length > 0);
}

function gitOnlyReads(args) {
  const start = args.findIndex((arg, index) => !["--no-pager", "-C"].includes(arg) && args[index - 1] !== "-C");
  const [command, ...options] = args.slice(start);
  // Git accepts a shortened option, such as --outp for --output
  const writesOrRuns = (option) =>
    (option.length > 2 &&
      ["--output", "--open-files-in-pager"].some((name) => name.startsWith(option.split("=")[0]))) ||
    (command === "grep" && /^-\w*O/.test(option));
  return gitCommands.includes(command) && !options.some(writesOrRuns);
}

function onlyReads([program, ...args]) {
  switch (program) {
    case "git":
      return gitOnlyReads(args);
    case "find":
      return !args.some((arg) => /^-(delete|exec|ok|fprint|fls)/.test(arg));
    case "sort":
      return !args.some((arg) => /^(-\w*o|--[co])/.test(arg));
    case "sed":
      return (
        args[0] === "-n" && /^\d+(,(\d+|\$))?p$/.test(args[1]) && !args.slice(2).some((arg) => arg.startsWith("-"))
      );
    default:
      return plainPrograms.includes(program);
  }
}

const { tool_input: toolInput } = await json(process.stdin);

if (!parse(toolInput.command ?? "")?.every(onlyReads)) {
  console.error(
    `Blocked: the reviewer runs only commands that read. Use git (${gitCommands.join(", ")}), ${plainPrograms.join(", ")}, find, sort, or sed -n '10,20p'. They can be joined with |, && or ;. Put patterns in single quotes, and leave out $, braces, comments and writing to a file. Don't look for another way to run what was blocked.`,
  );
  process.exit(2);
}
