"""The command line for `npm run seed` and `npm run clear`."""

import sys

from sqlalchemy.exc import OperationalError

from accountable.db import setup

COMMANDS = {
    "seed": (setup.seed, "Accountable now has fresh sample data. If it's open in a browser, refresh the page."),
    "clear": (setup.clear, "Accountable is now empty. If it's open in a browser, refresh the page."),
}


def main(arguments: list[str]) -> int:
    if len(arguments) != 1 or arguments[0] not in COMMANDS:
        print(f"Use one of these commands: {', '.join(COMMANDS)}", file=sys.stderr)
        return 2
    run, message = COMMANDS[arguments[0]]
    try:
        run()
    except OperationalError as error:
        print(f"Nothing was changed, because the database couldn't be used: {error.orig}", file=sys.stderr)
        return 1
    print(message)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
