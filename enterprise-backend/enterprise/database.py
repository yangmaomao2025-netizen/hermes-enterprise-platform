"""Enterprise SQLite database — shared connection and schema."""

import sqlite3
import os
from pathlib import Path
from contextlib import contextmanager

from enterprise.utils import get_hermes_home


_DB_NAME = "enterprise.db"
_SCHEMA_VERSION = 1


def _db_path() -> Path:
    return get_hermes_home() / "enterprise" / _DB_NAME


def _ensure_db_dir() -> None:
    _db_path().parent.mkdir(parents=True, exist_ok=True)


def _init_schema(conn: sqlite3.Connection) -> None:
    """Create tables if they don't exist. Idempotent."""
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")

    conn.executescript("""
    -- Platform users
    CREATE TABLE IF NOT EXISTS platform_user (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        username    TEXT    NOT NULL UNIQUE,
        password_hash TEXT  NOT NULL,
        display_name TEXT,
        email       TEXT,
        role        TEXT    NOT NULL DEFAULT 'business_admin',
        is_active   INTEGER NOT NULL DEFAULT 1,
        created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- User-Agent authorization
    CREATE TABLE IF NOT EXISTS platform_user_agent (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id     INTEGER NOT NULL REFERENCES platform_user(id) ON DELETE CASCADE,
        agent_id    TEXT    NOT NULL,
        created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id, agent_id)
    );

    -- UI preferences
    CREATE TABLE IF NOT EXISTS platform_ui_preference (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id     INTEGER NOT NULL REFERENCES platform_user(id) ON DELETE CASCADE,
        theme       TEXT    NOT NULL DEFAULT 'default',
        mode        TEXT    NOT NULL DEFAULT 'light',
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id)
    );

    -- Audit log
    CREATE TABLE IF NOT EXISTS platform_audit_log (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id     INTEGER,
        action      TEXT    NOT NULL,
        resource    TEXT,
        resource_id TEXT,
        detail      TEXT,
        ip_address  TEXT,
        created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- Operation record (sync/import/validate results)
    CREATE TABLE IF NOT EXISTS platform_operation_record (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id     INTEGER,
        operation   TEXT    NOT NULL,
        target      TEXT,
        status      TEXT    NOT NULL DEFAULT 'pending',
        result      TEXT,
        started_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        finished_at TEXT
    );

    -- Assistant profile (宁唐助手)
    CREATE TABLE IF NOT EXISTS platform_assistant_profile (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        name        TEXT    NOT NULL DEFAULT 'ningtang',
        system_prompt TEXT,
        model       TEXT,
        provider    TEXT,
        base_url    TEXT,
        api_key     TEXT,
        is_active   INTEGER NOT NULL DEFAULT 1,
        created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- Uploaded file index
    CREATE TABLE IF NOT EXISTS platform_uploaded_file (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id     TEXT    NOT NULL UNIQUE,
        agent_id    TEXT,
        user_id     INTEGER,
        session_id  TEXT,
        original_name TEXT NOT NULL,
        stored_name TEXT  NOT NULL,
        stored_path TEXT  NOT NULL,
        mime_type   TEXT,
        size        INTEGER,
        uploaded_at TEXT    NOT NULL DEFAULT (datetime('now')),
        uploaded_by INTEGER,
        status      TEXT    NOT NULL DEFAULT 'active'
    );

    -- Upload storage policy
    CREATE TABLE IF NOT EXISTS platform_upload_storage_policy (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        upload_root TEXT    NOT NULL,
        naming_strategy TEXT NOT NULL DEFAULT 'timestamp-shortid-safename',
        layer_strategy  TEXT NOT NULL DEFAULT 'agent-user-date-session',
        max_size_mb INTEGER NOT NULL DEFAULT 100,
        allowed_types TEXT,
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- Schema version tracking
    CREATE TABLE IF NOT EXISTS platform_schema_version (
        version   INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    """)

    # Indexes for common queries
    conn.executescript("""
    CREATE INDEX IF NOT EXISTS idx_audit_user ON platform_audit_log(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_audit_action ON platform_audit_log(action, created_at);
    CREATE INDEX IF NOT EXISTS idx_operation_status ON platform_operation_record(status);
    CREATE INDEX IF NOT EXISTS idx_uploaded_file_agent ON platform_uploaded_file(agent_id);
    CREATE INDEX IF NOT EXISTS idx_uploaded_file_session ON platform_uploaded_file(session_id);
    """)

    # Record schema version
    conn.execute(
        "INSERT OR IGNORE INTO platform_schema_version (version) VALUES (?)",
        (_SCHEMA_VERSION,)
    )


@contextmanager
def get_connection() -> sqlite3.Connection:
    """Get a database connection (context manager, auto-commits)."""
    _ensure_db_dir()
    conn = sqlite3.connect(str(_db_path()), timeout=30)
    conn.row_factory = sqlite3.Row
    try:
        _init_schema(conn)
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Initialize the database (call at startup)."""
    with get_connection():
        pass
