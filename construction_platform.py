```python
#!/usr/bin/env python3
"""
ApexStruct Enterprise Construction Management & Client Portal Platform.

A full-stack, single-file Python web application built on FastAPI, Pydantic v2,
Jinja2, and SQLite3 featuring:
  - Role-Based Access Control (RBAC) with PBKDF2-HMAC-SHA256 & signed tokens
  - Sliding-window API rate-limiting & audit-logging middleware
  - Critical Path Method (CPM) milestone scheduler (topological sort + float)
  - Earned Value Management (EVM) analytics (CPI, SPI, EAC, VAC)
  - Parametric Bill of Quantities (BOQ) & structural cost estimator
  - Multi-view Server-Side Rendered (SSR) construction website + REST API (/docs)

Run server:
    python3 construction_platform.py --host 0.0.0.0 --port 8000

Run built-in verification suite:
    python3 construction_platform.py --test
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import hmac
import json
import logging
import math
import os
import secrets
import sqlite3
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
from enum import Enum
from typing import Any, Callable, Deque, Dict, Generator, List, Optional, Tuple

import uvicorn
from fastapi import Depends, FastAPI, Form, HTTPException, Query, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from jinja2 import BaseLoader, Environment, select_autoescape
from pydantic import BaseModel, Field, validator

# ---------------------------------------------------------------------------
# 1. Configuration & Logging
# ---------------------------------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("apexstruct")


@dataclass(frozen=True)
class AppConfig:
    app_name: str = "ApexStruct Engineering & Construction"
    version: str = "2.4.0"
    db_path: str = os.environ.get("APEX_DB_PATH", "apexstruct.db")
    secret_key: str = os.environ.get("APEX_SECRET_KEY", "dev-secret-change-in-prod-9f8a7b6c")
    token_ttl_seconds: int = 86400
    rate_limit_requests: int = 120
    rate_limit_window_seconds: int = 60


CONFIG = AppConfig()


# ---------------------------------------------------------------------------
# 2. Domain Enums & Pydantic Schemas
# ---------------------------------------------------------------------------

class UserRole(str, Enum):
    ADMIN = "ADMIN"
    PROJECT_MANAGER = "PROJECT_MANAGER"
    ENGINEER = "ENGINEER"
    CLIENT = "CLIENT"


class ProjectSector(str, Enum):
    COMMERCIAL = "COMMERCIAL"
    INFRASTRUCTURE = "INFRASTRUCTURE"
    INDUSTRIAL = "INDUSTRIAL"
    RESIDENTIAL = "RESIDENTIAL"


class ProjectStatus(str, Enum):
    PLANNING = "PLANNING"
    ACTIVE = "ACTIVE"
    ON_HOLD = "ON_HOLD"
    COMPLETED = "COMPLETED"


class MilestoneStatus(str, Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    DELAYED = "DELAYED"


class EquipmentStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    DEPLOYED = "DEPLOYED"
    MAINTENANCE = "MAINTENANCE"


class BidStatus(str, Enum):
    SUBMITTED = "SUBMITTED"
    UNDER_REVIEW = "UNDER_REVIEW"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class SoilClass(str, Enum):
    ROCK = "ROCK"
    STIFF_CLAY = "STIFF_CLAY"
    SANDY_LOAM = "SANDY_LOAM"
    SOFT_ALLUVIAL = "SOFT_ALLUVIAL"


class FinishGrade(str, Enum):
    ECONOMY = "ECONOMY"
    STANDARD = "STANDARD"
    PREMIUM = "PREMIUM"
    LUXURY = "LUXURY"


class EstimateRequest(BaseModel):
    project_name: str = Field(..., min_length=3, max_length=120)
    sector: ProjectSector
    gross_floor_area_sqm: float = Field(..., gt=50, le=500000)
    floors: int = Field(..., ge=1, le=120)
    soil_class: SoilClass = SoilClass.STIFF_CLAY
    finish_grade: FinishGrade = FinishGrade.STANDARD
    region_multiplier: float = Field(1.0, ge=0.6, le=2.5)
    include_solar_mep: bool = False


class BidCreateRequest(BaseModel):
    client_name: str = Field(..., min_length=2, max_length=100)
    client_email: str = Field(..., min_length=5, max_length=120)
    company: str = Field(..., min_length=2, max_length=120)
    sector: ProjectSector
    location: str = Field(..., min_length=2, max_length=120)
    estimated_budget_usd: float = Field(..., gt=10000)
    target_duration_months: int = Field(..., ge=1, le=120)
    scope_summary: str = Field(..., min_length=10, max_length=2000)

    @validator("client_email")
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email address format")
        return v.strip().lower()


class ProjectCreateRequest(BaseModel):
    code: str = Field(..., min_length=3, max_length=24)
    name: str = Field(..., min_length=3, max_length=140)
    sector: ProjectSector
    location: str = Field(..., min_length=2, max_length=120)
    budget_usd: float = Field(..., gt=0)
    planned_duration_days: int = Field(..., ge=7, le=3650)
    description: str = Field(..., min_length=10, max_length=1500)


class MilestoneCreateRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=16)
    title: str = Field(..., min_length=3, max_length=120)
    duration_days: int = Field(..., ge=1, le=730)
    planned_cost_usd: float = Field(..., ge=0)
    actual_cost_usd: float = Field(0.0, ge=0)
    percent_complete: float = Field(0.0, ge=0.0, le=100.0)
    dependencies: List[str] = Field(default_factory=list)
    status: MilestoneStatus = MilestoneStatus.PENDING


class SafetyIncidentRequest(BaseModel):
    project_id: int = Field(..., ge=1)
    severity: str = Field(..., regex="^(LOW|MEDIUM|HIGH|CRITICAL)$")
    category: str = Field(..., min_length=3, max_length=60)
    description: str = Field(..., min_length=5, max_length=1000)


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=64)
    password: str = Field(..., min_length=4, max_length=128)


# ---------------------------------------------------------------------------
# 3. Security: Password Hashing, Signed Tokens, & Rate Limiting
# ---------------------------------------------------------------------------

def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt_bytes = bytes.fromhex(salt) if salt else secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_bytes, 120_000)
    return f"{salt_bytes.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, _ = stored_hash.split("$", 1)
        expected = hash_password(password, salt=salt_hex)
        return hmac.compare_digest(expected, stored_hash)
    except Exception:
        return False


def create_access_token(payload: Dict[str, Any], ttl: int = CONFIG.token_ttl_seconds) -> str:
    data = {**payload, "exp": int(time.time()) + ttl}
    raw = base64.urlsafe_b64encode(json.dumps(data, separators=(",", ":")).encode()).decode()
    sig = hmac.new(CONFIG.secret_key.encode(), raw.encode(), hashlib.sha256).hexdigest()
    return f"{raw}.{sig}"


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        raw, sig = token.split(".", 1)
        expected_sig = hmac.new(CONFIG.secret_key.encode(), raw.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected_sig):
            return None
        payload = json.loads(base64.urlsafe_b64decode(raw.encode()).decode())
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> Tuple[bool, int]:
        now = time.monotonic()
        q = self._hits[key]
        cutoff = now - self.window_seconds
        while q and q[0] < cutoff:
            q.popleft()
        if len(q) >= self.max_requests:
            return False, 0
        q.append(now)
        return True, self.max_requests - len(q)


RATE_LIMITER = SlidingWindowRateLimiter(
    CONFIG.rate_limit_requests, CONFIG.rate_limit_window_seconds
)


# ---------------------------------------------------------------------------
# 4. Engineering & Financial Engines (CPM, EVM, Parametric BOQ)
# ---------------------------------------------------------------------------

@dataclass
class CPMNode:
    code: str
    title: str
    duration: int
    dependencies: List[str]
    early_start: int = 0
    early_finish: int = 0
    late_start: int = 0
    late_finish: int = 0
    total_float: int = 0
    is_critical: bool = False


class CPMScheduler:
    """
    Critical Path Method (CPM) engine using Kahn's topological sort,
    forward pass (ES/EF), and backward pass (LS/LF) to identify critical tasks.
    """

    @staticmethod
    def analyze(milestones: List[Dict[str, Any]]) -> Dict[str, Any]:
        if not milestones:
            return {"project_duration_days": 0, "critical_path": [], "nodes": []}

        nodes: Dict[str, CPMNode] = {}
        for m in milestones:
            deps = m.get("dependencies", [])
            if isinstance(deps, str):
                deps = json.loads(deps) if deps else []
            nodes[m["code"]] = CPMNode(
                code=m["code"],
                title=m["title"],
                duration=max(1, int(m["duration_days"])),
                dependencies=[d for d in deps if d != m["code"]],
            )

        adj: Dict[str, List[str]] = {c: [] for c in nodes}
        in_deg: Dict[str, int] = {c: 0 for c in nodes}
        for code, node in nodes.items():
            for dep in node.dependencies:
                if dep in nodes:
                    adj[dep].append(code)
                    in_deg[code] += 1

        queue: Deque[str] = deque([c for c, deg in in_deg.items() if deg == 0])
        topo_order: List[str] = []
        while queue:
            curr = queue.popleft()
            topo_order.append(curr)
            for nxt in adj[curr]:
                in_deg[nxt] -= 1
                if in_deg[nxt] == 0:
                    queue.append(nxt)

        if len(topo_order) != len(nodes):
            raise ValueError("Circular dependency detected in project milestones")

        for code in topo_order:
            node = nodes[code]
            valid_deps = [nodes[d] for d in node.dependencies if d in nodes]
            node.early_start = max((d.early_finish for d in valid_deps), default=0)
            node.early_finish = node.early_start + node.duration

        project_duration = max((n.early_finish for n in nodes.values()), default=0)

        for code in reversed(topo_order):
            node = nodes[code]
            successors = [nodes[s] for s in adj[code]]
            node.late_finish = min((s.late_start for s in successors), default=project_duration)
            node.late_start = node.late_finish - node.duration
            node.total_float = node.late_start - node.early_start
            node.is_critical = node.total_float == 0

        critical_path = [c for c in topo_order if nodes[c].is_critical]
        return {
            "project_duration_days": project_duration,
            "critical_path": critical_path,
            "nodes": [
                {
                    "code": nodes[c].code,
                    "title": nodes[c].title,
                    "duration": nodes[c].duration,
                    "dependencies": nodes[c].dependencies,
                    "early_start": nodes[c].early_start,
                    "early_finish": nodes[c].early_finish,
                    "late_start": nodes[c].late_start,
                    "late_finish": nodes[c].late_finish,
                    "total_float": nodes[c].total_float,
                    "is_critical": nodes[c].is_critical,
                }
                for c in topo_order
            ],
        }


class EVMAnalyzer:
    """Earned Value Management (EVM) calculator for project cost/schedule health."""

    @staticmethod
    def compute(budget_at_completion: float, milestones: List[Dict[str, Any]], elapsed_ratio: float = 0.55) -> Dict[str, Any]:
        if not milestones:
            return {
                "bac": budget_at_completion,
                "pv": 0.0,
                "ev": 0.0,
                "ac": 0.0,
                "cpi": 1.0,
                "spi": 1.0,
                "eac": budget_at_completion,
                "vac": 0.0,
                "health": "ON_TRACK",
            }

        total_planned = sum(float(m["planned_cost_usd"]) for m in milestones) or budget_at_completion
        ev = sum(float(m["planned_cost_usd"]) * (float(m["percent_complete"]) / 100.0) for m in milestones)
        ac = sum(float(m["actual_cost_usd"]) for m in milestones)
        pv = round(total_planned * min(1.0, max(0.05, elapsed_ratio)), 2)

        cpi = round(ev / ac, 3) if ac > 0 else 1.0
        spi = round(ev / pv, 3) if pv > 0 else 1.0
        eac = round(budget_at_completion / cpi, 2) if cpi > 0 else budget_at_completion
        vac = round(budget_at_completion - eac, 2)

        if cpi >= 0.98 and spi >= 0.95:
            health = "HEALTHY"
        elif cpi >= 0.88 and spi >= 0.85:
            health = "WATCH"
        else:
            health = "AT_RISK"

        return {
            "bac": round(budget_at_completion, 2),
            "pv": round(pv, 2),
            "ev": round(ev, 2),
            "ac": round(ac, 2),
            "cpi": cpi,
            "spi": spi,
            "eac": eac,
            "vac": vac,
            "health": health,
        }


class ParametricEstimator:
    """
    Parametric Bill of Quantities (BOQ) & Structural Cost Estimator.
    Computes material quantities and segmented costs from architectural inputs.
    """

    SECTOR_BASE_RATE = {
        ProjectSector.COMMERCIAL: 1450.0,
        ProjectSector.INFRASTRUCTURE: 1820.0,
        ProjectSector.INDUSTRIAL: 1120.0,
        ProjectSector.RESIDENTIAL: 1280.0,
    }
    SOIL_FACTOR = {
        SoilClass.ROCK: 0.96,
        SoilClass.STIFF_CLAY: 1.00,
        SoilClass.SANDY_LOAM: 1.06,
        SoilClass.SOFT_ALLUVIAL: 1.18,
    }
    FINISH_FACTOR = {
        FinishGrade.ECONOMY: 0.85,
        FinishGrade.STANDARD: 1.00,
        FinishGrade.PREMIUM: 1.24,
        FinishGrade.LUXURY: 1.55,
    }

    @classmethod
    def estimate(cls, req: EstimateRequest) -> Dict[str, Any]:
        area = req.gross_floor_area_sqm
        floors = req.floors
        height_factor = 1.0 + max(0, floors - 3) * 0.018

        base_rate = cls.SECTOR_BASE_RATE[req.sector]
        soil_mult = cls.SOIL_FACTOR[req.soil_class]
        finish_mult = cls.FINISH_FACTOR[req.finish_grade]

        concrete_m3 = round(area * (0.38 + floors * 0.008) * soil_mult, 1)
        rebar_tons = round(concrete_m3 * 0.115, 2)
        formwork_sqm = round(area * 1.65, 1)
        labor_hours = round(area * (14.5 + floors * 0.35), 0)

        substructure_cost = round(area * 210.0 * soil_mult * req.region_multiplier, 2)
        superstructure_cost = round(area * base_rate * 0.42 * height_factor * req.region_multiplier, 2)
        mep_cost = round(area * base_rate * (0.28 if req.include_solar_mep else 0.23) * req.region_multiplier, 2)
        finishes_cost = round(area * base_rate * 0.25 * finish_mult * req.region_multiplier, 2)

        direct_subtotal = substructure_cost + superstructure_cost + mep_cost + finishes_cost
        general_conditions = round(direct_subtotal * 0.085, 2)
        contingency = round(direct_subtotal * 0.10, 2)
        total_estimate = round(direct_subtotal + general_conditions + contingency, 2)
        cost_per_sqm = round(total_estimate / area, 2)
        estimated_months = max(4, math.ceil((area ** 0.42) * 0.48 + floors * 0.45))

        return {
            "project_name": req.project_name,
            "sector": req.sector.value,
            "gross_floor_area_sqm": area,
            "floors": floors,
            "quantities": {
                "concrete_m3": concrete_m3,
                "structural_rebar_tons": rebar_tons,
                "formwork_sqm": formwork_sqm,
                "estimated_labor_hours": int(labor_hours),
            },
            "cost_breakdown_usd": {
                "substructure_and_foundations": substructure_cost,
                "superstructure_and_envelope": superstructure_cost,
                "mep_and_systems": mep_cost,
                "interior_and_finishes": finishes_cost,
                "general_conditions_8_5pct": general_conditions,
                "contingency_reserve_10pct": contingency,
            },
            "total_estimated_cost_usd": total_estimate,
            "cost_per_sqm_usd": cost_per_sqm,
            "estimated_duration_months": estimated_months,
        }


# ---------------------------------------------------------------------------
# 5. SQLite Database & Repository Layer
# ---------------------------------------------------------------------------

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    sector TEXT NOT NULL,
    status TEXT NOT NULL,
    location TEXT NOT NULL,
    budget_usd REAL NOT NULL,
    planned_duration_days INTEGER NOT NULL,
    description TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    duration_days INTEGER NOT NULL,
    planned_cost_usd REAL NOT NULL,
    actual_cost_usd REAL NOT NULL DEFAULT 0.0,
    percent_complete REAL NOT NULL DEFAULT 0.0,
    dependencies TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'PENDING',
    UNIQUE(project_id, code),
    FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_tag TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    assigned_project_id INTEGER,
    hourly_rate_usd REAL NOT NULL,
    last_inspection TEXT NOT NULL,
    FOREIGN KEY(assigned_project_id) REFERENCES projects(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS bids (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_code TEXT UNIQUE NOT NULL,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    company TEXT NOT NULL,
    sector TEXT NOT NULL,
    location TEXT NOT NULL,
    estimated_budget_usd REAL NOT NULL,
    target_duration_months INTEGER NOT NULL,
    scope_summary TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SUBMITTED',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS safety_incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    severity TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    reported_by TEXT NOT NULL,
    reported_at TEXT NOT NULL,
    FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TEXT NOT NULL
);
"""


class Database:
    def __init__(self, db_path: str) -> None:
        self.db_path = db_path

    @contextmanager
    def connect(s
