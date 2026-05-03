"""Enterprise utilities — standalone helpers with no Hermes internal dependencies."""

import os
from pathlib import Path


def get_hermes_home() -> Path:
    """Return the Hermes home directory (default: ~/.hermes).

    Reads HERMES_HOME env var, falls back to ~/.hermes.
    This is a copy of hermes_constants.get_hermes_home() so that enterprise
    does not need to import Hermes internal modules.
    """
    val = os.environ.get("HERMES_HOME", "").strip()
    return Path(val) if val else Path.home() / ".hermes"
