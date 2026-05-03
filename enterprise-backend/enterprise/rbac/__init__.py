"""Role-Based Access Control for Hermes Enterprise."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable


# Role hierarchy (higher number = more permissions)
ROLE_LEVELS = {
    "platform_admin": 3,
    "ops": 2,
    "business_admin": 1,
}

# Permission definitions
# Format: "resource:action"
PERMISSIONS = {
    # Dashboard
    "dashboard:view",
    # Assistant
    "assistant:use",
    "assistant:configure",
    # Services
    "services:view",
    "services:execute",
    "services:restart",
    # Models
    "models:view",
    "models:edit",
    "models:test",
    # Channels
    "channels:view",
    "channels:edit",
    "channels:pair",
    # Agents
    "agents:view",
    "agents:edit",
    "agents:delete",
    # User-Agent authorization
    "user_agents:view",
    "user_agents:edit",
    # Session viewing
    "sessions:view",
    "sessions:send",
    # Workspaces
    "workspaces:view",
    "workspaces:edit",
    # Memory
    "memory:view",
    "memory:reindex",
    # Backup
    "backups:view",
    "backups:create",
    "backups:restore",
    # Logs
    "logs:view",
    "logs:export",
    # Security
    "security:view",
    "security:edit",
    # Admin
    "admin:users",
    "admin:audit",
    "admin:settings",
}

# Role → permissions mapping
ROLE_PERMISSIONS: dict[str, set[str]] = {
    "platform_admin": PERMISSIONS.copy(),
    "ops": {
        "dashboard:view",
        "assistant:use",
        "services:view",
        "services:execute",
        "models:view",
        "channels:view",
        "agents:view",
        "sessions:view",
        "workspaces:view",
        "memory:view",
        "backups:view",
        "logs:view",
        "logs:export",
        "security:view",
    },
    "business_admin": {
        "dashboard:view",
        "assistant:use",
        "services:view",
        "models:view",
        "channels:view",
        "agents:view",
        "user_agents:view",
        "sessions:view",
        "workspaces:view",
        "memory:view",
        "backups:view",
        "logs:view",
    },
}


@dataclass
class PermissionCheck:
    """Result of a permission check."""
    allowed: bool
    reason: str = ""


def has_permission(role: str, permission: str) -> PermissionCheck:
    """Check if a role has a specific permission."""
    if role not in ROLE_LEVELS:
        return PermissionCheck(False, f"Unknown role: {role}")

    role_perms = ROLE_PERMISSIONS.get(role, set())
    if permission in role_perms:
        return PermissionCheck(True)
    return PermissionCheck(False, f"Role '{role}' lacks permission '{permission}'")


def has_any_permission(role: str, permissions: list[str]) -> PermissionCheck:
    """Check if a role has any of the given permissions."""
    for perm in permissions:
        result = has_permission(role, perm)
        if result.allowed:
            return PermissionCheck(True)
    return PermissionCheck(False, "No matching permissions")


def require_permission(permission: str):
    """Decorator that enforces a permission check on a FastAPI route.

    Usage:
        @router.post("/models")
        @require_permission("models:edit")
        async def create_model(user: dict = Depends(get_current_user)):
            ...
    """
    def decorator(func: Callable) -> Callable:
        def wrapper(*args, **kwargs):
            # Extract user from kwargs (set by FastAPI dependency)
            user = kwargs.get("current_user") or kwargs.get("user")
            if user is None:
                # Try positional args (first arg after self)
                for arg in args:
                    if isinstance(arg, dict) and "role" in arg:
                        user = arg
                        break

            if user is None:
                return {"error": "Authentication required", "status": 401}

            role = user.get("role", "")
            result = has_permission(role, permission)
            if not result.allowed:
                return {"error": f"Forbidden: {result.reason}", "status": 403}

            return func(*args, **kwargs)
        return wrapper
    return decorator


def get_role_display(role: str) -> str:
    """Get display name for a role."""
    display_names = {
        "platform_admin": "平台管理员",
        "ops": "运维人员",
        "business_admin": "业务管理员",
    }
    return display_names.get(role, role)


def get_role_description(role: str) -> str:
    """Get description for a role."""
    descriptions = {
        "platform_admin": "完全控制平台配置、用户、审计和系统设置",
        "ops": "查看服务状态、执行运维命令、查看日志和诊断",
        "business_admin": "管理用户-Agent 授权、查看会话和业务配置",
    }
    return descriptions.get(role, "")


def list_role_permissions(role: str) -> list[str]:
    """List all permissions for a role."""
    return sorted(ROLE_PERMISSIONS.get(role, set()))
