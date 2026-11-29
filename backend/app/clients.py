"""Lexora Phase 2: local client and matter registry.

This module is additive: it stores clients and matters in separate JSON files
under backend/data and does not rewrite the existing consultation database.
"""
from __future__ import annotations

import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
CLIENTS_FILE = DATA_DIR / "clients.json"
MATTERS_FILE = DATA_DIR / "matters.json"

router = APIRouter(tags=["clients-and-matters"])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _read(path: Path) -> list[dict]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        return []
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
        return value if isinstance(value, list) else []
    except (json.JSONDecodeError, OSError):
        raise HTTPException(
            status_code=500,
            detail=f"Could not read local registry file: {path.name}",
        )


def _write(path: Path, rows: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=path.stem + "-", suffix=".tmp", dir=DATA_DIR)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(rows, handle, ensure_ascii=False, indent=2)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


class ClientCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    phone: str = Field(default="", max_length=40)
    email: str = Field(default="", max_length=254)
    address: str = Field(default="", max_length=500)
    notes: str = Field(default="", max_length=2000)


class ClientUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    phone: Optional[str] = Field(default=None, max_length=40)
    email: Optional[str] = Field(default=None, max_length=254)
    address: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MatterCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    category: str = Field(default="General", max_length=100)
    description: str = Field(default="", max_length=3000)
    reference: str = Field(default="", max_length=100)


class MatterUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    category: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=3000)
    reference: Optional[str] = Field(default=None, max_length=100)
    status: Optional[str] = Field(default=None, max_length=40)


def _find(rows: list[dict], row_id: str) -> Optional[dict]:
    return next((row for row in rows if row.get("id") == row_id), None)


@router.get("/clients")
def list_clients():
    return sorted(_read(CLIENTS_FILE), key=lambda row: row.get("created_at", ""), reverse=True)


@router.post("/clients", status_code=status.HTTP_201_CREATED)
def create_client(payload: ClientCreate):
    rows = _read(CLIENTS_FILE)
    email = payload.email.strip().casefold()
    if email and any((r.get("email") or "").strip().casefold() == email for r in rows):
        raise HTTPException(status_code=409, detail="A client with this email already exists.")
    row = {
        "id": str(uuid4()),
        **payload.model_dump(),
        "created_at": _now(),
        "updated_at": _now(),
    }
    row["full_name"] = row["full_name"].strip()
    row["email"] = row["email"].strip()
    _write(CLIENTS_FILE, [row, *rows])
    return row


@router.get("/clients/{client_id}")
def get_client(client_id: str):
    row = _find(_read(CLIENTS_FILE), client_id)
    if not row:
        raise HTTPException(status_code=404, detail="Client not found.")
    return row


@router.patch("/clients/{client_id}")
def update_client(client_id: str, payload: ClientUpdate):
    rows = _read(CLIENTS_FILE)
    row = _find(rows, client_id)
    if not row:
        raise HTTPException(status_code=404, detail="Client not found.")
    changes = payload.model_dump(exclude_unset=True)
    new_email = changes.get("email")
    if new_email:
        normalized = new_email.strip().casefold()
        if any(r.get("id") != client_id and (r.get("email") or "").strip().casefold() == normalized for r in rows):
            raise HTTPException(status_code=409, detail="A client with this email already exists.")
        changes["email"] = new_email.strip()
    if "full_name" in changes and changes["full_name"] is not None:
        changes["full_name"] = changes["full_name"].strip()
    row.update(changes)
    row["updated_at"] = _now()
    _write(CLIENTS_FILE, rows)
    return row


@router.get("/clients/{client_id}/matters")
def list_client_matters(client_id: str):
    if not _find(_read(CLIENTS_FILE), client_id):
        raise HTTPException(status_code=404, detail="Client not found.")
    rows = [row for row in _read(MATTERS_FILE) if row.get("client_id") == client_id]
    return sorted(rows, key=lambda row: row.get("created_at", ""), reverse=True)


@router.post("/clients/{client_id}/matters", status_code=status.HTTP_201_CREATED)
def create_matter(client_id: str, payload: MatterCreate):
    if not _find(_read(CLIENTS_FILE), client_id):
        raise HTTPException(status_code=404, detail="Client not found.")
    rows = _read(MATTERS_FILE)
    row = {
        "id": str(uuid4()),
        "client_id": client_id,
        **payload.model_dump(),
        "status": "Open",
        "created_at": _now(),
        "updated_at": _now(),
    }
    row["title"] = row["title"].strip()
    _write(MATTERS_FILE, [row, *rows])
    return row


@router.get("/matters")
def list_matters(client_id: Optional[str] = None):
    rows = _read(MATTERS_FILE)
    if client_id:
        rows = [row for row in rows if row.get("client_id") == client_id]
    return sorted(rows, key=lambda row: row.get("created_at", ""), reverse=True)


@router.get("/matters/{matter_id}")
def get_matter(matter_id: str):
    row = _find(_read(MATTERS_FILE), matter_id)
    if not row:
        raise HTTPException(status_code=404, detail="Matter not found.")
    return row


@router.patch("/matters/{matter_id}")
def update_matter(matter_id: str, payload: MatterUpdate):
    rows = _read(MATTERS_FILE)
    row = _find(rows, matter_id)
    if not row:
        raise HTTPException(status_code=404, detail="Matter not found.")
    changes = payload.model_dump(exclude_unset=True)
    if "title" in changes and changes["title"] is not None:
        changes["title"] = changes["title"].strip()
    row.update(changes)
    row["updated_at"] = _now()
    _write(MATTERS_FILE, rows)
    return row
