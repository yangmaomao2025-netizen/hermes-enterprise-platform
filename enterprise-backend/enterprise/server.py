"""Hermes Enterprise FastAPI Server — 宁唐健康企业智能体服务平台后端."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException, Request, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from enterprise.database import init_db
from enterprise.auth import create_token, verify_token, revoke_token
from enterprise.users import (
    authenticate, create_user, get_user, list_users, update_user,
    delete_user, search_users, assign_agent_to_user, unassign_agent_from_user,
    get_user_agents, ensure_default_admin, PlatformUser,
)
from enterprise.rbac import has_permission, get_role_display, ROLE_PERMISSIONS
from enterprise.audit import log_action, get_audit_logs, get_audit_log_count
from enterprise.openclaw_adapter import router as openclaw_router


# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Hermes Enterprise API",
    description="宁唐健康企业智能体服务平台",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restricted in production via config
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Auth dependency
# ---------------------------------------------------------------------------

async def get_current_user(
    authorization: Optional[str] = Header(None),
) -> dict:
    """Extract and verify the current user from the Authorization header."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Invalid auth scheme")

    payload = verify_token(token)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    return payload


def require_permission(permission: str):
    """Create a dependency that checks a specific permission."""
    async def _check(user: dict = Depends(get_current_user)) -> dict:
        result = has_permission(user["role"], permission)
        if not result.allowed:
            raise HTTPException(status_code=403, detail=result.reason)
        return user
    return _check


# ---------------------------------------------------------------------------
# Request/Response models
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    user_id: int
    username: str
    display_name: str
    role: str
    role_display: str


class CreateUserRequest(BaseModel):
    username: str
    password: str
    display_name: str = ""
    email: str = ""
    role: str = "business_admin"


class UpdateUserRequest(BaseModel):
    display_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    new_password: Optional[str] = None


class AssignAgentRequest(BaseModel):
    agent_id: str


# ---------------------------------------------------------------------------
# Auth endpoints
# ---------------------------------------------------------------------------

@app.post("/api/auth/login", response_model=LoginResponse)
async def login(req: LoginRequest):
    """Authenticate and return a JWT token."""
    user = authenticate(req.username, req.password)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_token(user.id, user.username, user.role)
    log_action("login", user_id=user.id, detail=f"User {user.username} logged in")

    return LoginResponse(
        token=token,
        user_id=user.id,
        username=user.username,
        display_name=user.display_name,
        role=user.role,
        role_display=get_role_display(user.role),
    )


@app.post("/api/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    """Revoke the current token."""
    if authorization:
        _, _, token = authorization.partition(" ")
        revoke_token(token)
    return {"status": "ok"}


@app.get("/api/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    """Get current user info."""
    db_user = get_user(user["sub"])
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "id": db_user.id,
        "username": db_user.username,
        "display_name": db_user.display_name,
        "email": db_user.email,
        "role": db_user.role,
        "role_display": get_role_display(db_user.role),
        "is_active": db_user.is_active,
    }


# ---------------------------------------------------------------------------
# User management endpoints
# ---------------------------------------------------------------------------

@app.get("/api/users")
async def api_list_users(user: dict = Depends(require_permission("admin:users"))):
    """List all platform users."""
    users = list_users(active_only=False)
    return {
        "users": [
            {
                "id": u.id,
                "username": u.username,
                "display_name": u.display_name,
                "email": u.email,
                "role": u.role,
                "role_display": get_role_display(u.role),
                "is_active": u.is_active,
                "created_at": u.created_at,
            }
            for u in users
        ]
    }


@app.post("/api/users")
async def api_create_user(
    req: CreateUserRequest,
    user: dict = Depends(require_permission("admin:users")),
):
    """Create a new platform user."""
    try:
        new_user = create_user(
            username=req.username,
            password=req.password,
            display_name=req.display_name,
            email=req.email,
            role=req.role,
        )
        log_action("user.create", user_id=user["sub"], resource="user", resource_id=str(new_user.id))
        return {"id": new_user.id, "username": new_user.username}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/users/search")
async def api_search_users(
    q: str,
    user: dict = Depends(require_permission("admin:users")),
):
    """Search users."""
    results = search_users(q)
    return {
        "users": [
            {
                "id": u.id,
                "username": u.username,
                "display_name": u.display_name,
                "role": u.role,
                "role_display": get_role_display(u.role),
            }
            for u in results
        ]
    }


@app.put("/api/users/{user_id}")
async def api_update_user(
    user_id: int,
    req: UpdateUserRequest,
    current: dict = Depends(require_permission("admin:users")),
):
    """Update a user."""
    updated = update_user(
        user_id=user_id,
        display_name=req.display_name,
        email=req.email,
        role=req.role,
        is_active=req.is_active,
        new_password=req.new_password,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="User not found")

    log_action("user.update", user_id=current["sub"], resource="user", resource_id=str(user_id))
    return {"id": updated.id, "username": updated.username}


@app.delete("/api/users/{user_id}")
async def api_delete_user(
    user_id: int,
    user: dict = Depends(require_permission("admin:users")),
):
    """Soft-delete a user."""
    if delete_user(user_id):
        log_action("user.delete", user_id=user["sub"], resource="user", resource_id=str(user_id))
        return {"status": "ok"}
    raise HTTPException(status_code=404, detail="User not found")


# ---------------------------------------------------------------------------
# User-Agent authorization endpoints
# ---------------------------------------------------------------------------

@app.get("/api/users/{user_id}/agents")
async def api_get_user_agents(
    user_id: int,
    current: dict = Depends(require_permission("user_agents:view")),
):
    """Get agents assigned to a user."""
    agents = get_user_agents(user_id)
    return {"user_id": user_id, "agents": agents}


@app.post("/api/users/{user_id}/agents")
async def api_assign_agent(
    user_id: int,
    req: AssignAgentRequest,
    current: dict = Depends(require_permission("user_agents:edit")),
):
    """Assign an agent to a user."""
    if assign_agent_to_user(user_id, req.agent_id):
        log_action("agent.assign", user_id=current["sub"], resource="user_agent",
                   resource_id=f"{user_id}:{req.agent_id}")
        return {"status": "ok"}
    raise HTTPException(status_code=400, detail="Failed to assign agent")


@app.delete("/api/users/{user_id}/agents/{agent_id}")
async def api_unassign_agent(
    user_id: int,
    agent_id: str,
    current: dict = Depends(require_permission("user_agents:edit")),
):
    """Revoke an agent from a user."""
    if unassign_agent_from_user(user_id, agent_id):
        log_action("agent.unassign", user_id=current["sub"], resource="user_agent",
                   resource_id=f"{user_id}:{agent_id}")
        return {"status": "ok"}
    raise HTTPException(status_code=404, detail="Assignment not found")


# ---------------------------------------------------------------------------
# Role/permission endpoints
# ---------------------------------------------------------------------------

@app.get("/api/roles")
async def api_list_roles(user: dict = Depends(get_current_user)):
    """List available roles and their permissions."""
    from enterprise.rbac import get_role_description, list_role_permissions
    return {
        "roles": [
            {
                "id": role,
                "display": get_role_display(role),
                "description": get_role_description(role),
                "permissions": sorted(perms),
            }
            for role, perms in sorted(
                ROLE_PERMISSIONS.items(),
                key=lambda x: {"platform_admin": 0, "ops": 1, "business_admin": 2}.get(x[0], 99),
            )
        ]
    }


# ---------------------------------------------------------------------------
# Audit log endpoints
# ---------------------------------------------------------------------------

@app.get("/api/audit")
async def api_get_audit_logs(
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    resource: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    current: dict = Depends(require_permission("admin:audit")),
):
    """Get audit logs."""
    logs = get_audit_logs(user_id=user_id, action=action, resource=resource, limit=limit, offset=offset)
    total = get_audit_log_count(user_id=user_id, action=action, resource=resource)
    return {"logs": logs, "total": total, "limit": limit, "offset": offset}


# ---------------------------------------------------------------------------
# Bootstrap / health
# ---------------------------------------------------------------------------

@app.get("/api/health")
async def health():
    """Health check."""
    return {"status": "ok", "service": "hermes-enterprise"}


@app.post("/api/bootstrap")
async def bootstrap():
    """Ensure default admin exists and return bootstrap info."""
    admin = ensure_default_admin()
    return {
        "admin_exists": admin is not None,
        "admin_username": admin.username if admin else None,
        "message": "Default admin created. Please change the password immediately." if admin else "Admin already exists",
    }


# ---------------------------------------------------------------------------
# Root redirect to frontend
# ---------------------------------------------------------------------------

@app.get("/")
async def root():
    """Redirect to the enterprise web console."""
    return {"message": "Hermes Enterprise API", "console": "http://localhost:5173", "docs": "/api/health"}


# ---------------------------------------------------------------------------
# OpenClaw API adapter (for existing frontend compatibility)
# ---------------------------------------------------------------------------

app.include_router(openclaw_router)


# ---------------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------------

@app.on_event("startup")
async def startup():
    """Initialize database and ensure default admin."""
    init_db()
    ensure_default_admin()


def main():
    """CLI entry point for hermes-enterprise."""
    import argparse
    import uvicorn

    parser = argparse.ArgumentParser(description="Hermes Enterprise Server")
    parser.add_argument("--host", default="0.0.0.0", help="Bind host")
    parser.add_argument("--port", type=int, default=18794, help="Bind port")
    parser.add_argument("--no-open", action="store_true", help="Don't open browser")
    args = parser.parse_args()

    if not args.no_open:
        import webbrowser
        webbrowser.open(f"http://localhost:{args.port}/api/health")

    uvicorn.run(app, host=args.host, port=args.port)


if __name__ == "__main__":
    main()
