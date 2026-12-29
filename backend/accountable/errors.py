"""What can go wrong, in words that can be shown to the user."""


class NotFound(Exception):
    def __init__(self, kind: str):
        self.message = f"We couldn't find that {kind}."
        super().__init__(self.message)


class RuleBroken(Exception):
    """Without a field, the problem is with the whole request."""

    def __init__(self, message: str, field: str | None = None):
        self.message = message
        self.field = field
        super().__init__(message)
