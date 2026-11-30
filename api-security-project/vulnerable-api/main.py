import copy
import os
import time
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from jose import jwt, JWTError
from passlib.context import CryptContext
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="Vulnerable API", docs_url="/docs", redoc_url="/redoc")

# API8: Wildcard CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API2: Hardcoded weak secret, no expiry
SECRET_KEY = "secret"
ALGORITHM = "HS256"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

users_db: dict = {
    1: {"id": 1, "username": "alice", "email": "alice@example.com",
        "password": pwd_context.hash("alice123"), "role": "user", "balance": 1000.0},
    2: {"id": 2, "username": "bob", "email": "bob@example.com",
        "password": pwd_context.hash("bob123"), "role": "user", "balance": 500.0},
    3: {"id": 3, "username": "admin", "email": "admin@example.com",
        "password": pwd_context.hash("admin123"), "role": "admin", "balance": 9999.0},
}

orders_db: dict = {
    1: {"id": 1, "user_id": 1, "item": "Laptop", "price": 999.99, "status": "shipped"},
    2: {"id": 2, "user_id": 2, "item": "Phone", "price": 499.99, "status": "pending"},
    3: {"id": 3, "user_id": 3, "item": "Server", "price": 4999.99, "status": "delivered"},
}


# Public product catalogue shared with the hardened API (same IDs and prices).
PRODUCTS: list = [
    {"id": 1, "name": "FIDO2 Security Key", "category": "Authentication", "price": 49.99, "stock": 42,
     "description": "Phishing-resistant hardware key for passwordless sign-in (USB-C + NFC)."},
    {"id": 2, "name": "Hardware Crypto Wallet", "category": "Authentication", "price": 129.00, "stock": 15,
     "description": "Air-gapped signing device with a secure element and tamper-evident case."},
    {"id": 3, "name": "Pocket Travel Router", "category": "Networking", "price": 89.00, "stock": 23,
     "description": "WireGuard-ready travel router for safer hotel and cafe Wi-Fi."},
    {"id": 4, "name": "Secure Edge Gateway", "category": "Networking", "price": 999.99, "stock": 4,
     "description": "Rack-mount gateway with IDS, TLS inspection and per-tenant isolation."},
    {"id": 5, "name": "Inline Network Tap", "category": "Networking", "price": 99.99, "stock": 11,
     "description": "Passive Gigabit tap for packet capture without a SPAN port."},
    {"id": 6, "name": "Smart Door Lock", "category": "IoT", "price": 179.00, "stock": 9,
     "description": "Wi-Fi deadbolt with an HTTP actuation API (see /api/v1/iot/actuate)."},
    {"id": 7, "name": "Environment Sensor Kit", "category": "IoT", "price": 39.50, "stock": 60,
     "description": "ESP32 temperature, humidity and pressure node that streams telemetry."},
    {"id": 8, "name": "USB Data Blocker", "category": "Accessories", "price": 12.99, "stock": 120,
     "description": "Charge-only adapter that physically disconnects USB data lines."},
]


class LoginRequest(BaseModel):
    username: str
    password: str


class UserUpdate(BaseModel):
    email: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = None      # API3: mass assignment — role should never be user-updatable
    balance: Optional[float] = None  # API3: balance should never be user-updatable


def create_token(user_id: int, username: str, role: str) -> str:
    # API2: no expiry claim
    return jwt.encode({"sub": str(user_id), "username": username, "role": role},
                      SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(authorization: str = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user = users_db.get(int(payload["sub"]))
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


@app.post("/auth/login")
def login(req: LoginRequest):
    for user in users_db.values():
        if user["username"] == req.username:
            if pwd_context.verify(req.password, user["password"]):
                return {"access_token": create_token(user["id"], user["username"], user["role"]),
                        "token_type": "bearer"}
            # API8: verbose error reveals that username exists but password is wrong
            raise HTTPException(status_code=401,
                                detail=f"Wrong password for user '{req.username}'")
    # API8: verbose error reveals username does not exist
    raise HTTPException(status_code=401, detail=f"User not found: '{req.username}'")


@app.get("/users/{user_id}")
def get_user(user_id: int, current_user: dict = Depends(get_current_user)):
    # API1: BOLA — no ownership check
    user = users_db.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {k: v for k, v in user.items() if k != "password"}


@app.put("/users/{user_id}")
def update_user(user_id: int, update: UserUpdate,
                current_user: dict = Depends(get_current_user)):
    # API1: BOLA — no ownership check
    # API3: accepts role and balance from request body
    user = users_db.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    data = update.model_dump(exclude_none=True)
    if "password" in data:
        data["password"] = pwd_context.hash(data["password"])
    user.update(data)
    return {"message": "Updated", "user": {k: v for k, v in user.items() if k != "password"}}


class OrderCreate(BaseModel):
    product_id: Optional[int] = None
    item: Optional[str] = None
    price: Optional[float] = None   # API6: the client decides what it pays
    quantity: int = 1


@app.get("/products")
def list_products(q: Optional[str] = None, category: Optional[str] = None):
    items = PRODUCTS
    if category:
        items = [p for p in items if p["category"].lower() == category.lower()]
    if q:
        needle = q.lower()
        items = [p for p in items if needle in (p["name"] + " " + p["description"]).lower()]
    return items


@app.get("/products/{product_id}")
def get_product(product_id: int):
    for p in PRODUCTS:
        if p["id"] == product_id:
            return p
    raise HTTPException(status_code=404, detail="Product not found")


@app.post("/orders")
def create_order(req: OrderCreate, current_user: dict = Depends(get_current_user)):
    product = next((p for p in PRODUCTS if p["id"] == req.product_id), None)
    item = req.item or (product["name"] if product else None)
    if not item:
        raise HTTPException(status_code=422, detail="item or product_id is required")
    # API6 (business-logic flaw): a client-supplied price wins over the catalogue price,
    # and quantity is unbounded, so zero or negative totals are accepted.
    unit = req.price if req.price is not None else (product["price"] if product else 0.0)
    new_id = max(orders_db.keys()) + 1 if orders_db else 1
    orders_db[new_id] = {
        "id": new_id,
        "user_id": current_user["id"],
        "product_id": req.product_id,
        "item": item,
        "quantity": req.quantity,
        "price": round(unit * req.quantity, 2),
        "status": "pending",
        "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    return orders_db[new_id]


@app.get("/orders/{order_id}")
def get_order(order_id: int, current_user: dict = Depends(get_current_user)):
    # API1: BOLA — any authenticated user reads any order
    order = orders_db.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@app.get("/users/{user_id}/orders")
def get_user_orders(user_id: int, current_user: dict = Depends(get_current_user)):
    # API1: BOLA — no ownership check
    return [o for o in orders_db.values() if o["user_id"] == user_id]


# API5: admin endpoints with no role check
@app.get("/admin/users")
def admin_list_users(current_user: dict = Depends(get_current_user)):
    return list(users_db.values())


@app.delete("/admin/users/{user_id}")
def admin_delete_user(user_id: int, current_user: dict = Depends(get_current_user)):
    if user_id not in users_db:
        raise HTTPException(status_code=404, detail="User not found")
    del users_db[user_id]
    return {"message": "User deleted"}


@app.get("/admin/orders")
def admin_list_orders(current_user: dict = Depends(get_current_user)):
    return list(orders_db.values())


# API8: debug endpoint exposes secret key and internal config
@app.get("/debug/config")
def debug_config():
    return {
        "secret_key": SECRET_KEY,
        "algorithm": ALGORITHM,
        "environment": "vulnerable",
        "users_count": len(users_db),
        "server_time": time.time(),
        "debug_mode": True,
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "vulnerable-api"}


_SEED = {"users": copy.deepcopy(users_db), "orders": copy.deepcopy(orders_db)}


@app.post("/lab/reset", include_in_schema=False)
def lab_reset():
    """Restore the demo users and orders (attack-lab exercises mutate them)."""
    users_db.clear()
    users_db.update(copy.deepcopy(_SEED["users"]))
    orders_db.clear()
    orders_db.update(copy.deepcopy(_SEED["orders"]))
    return {"status": "reset", "users": len(users_db), "orders": len(orders_db)}


# ── IoT API Vulnerable Endpoints ──────────────────────────────────────────
@app.get("/api/v1/iot/telemetry")
def get_iot_telemetry():
    """Unauthenticated cleartext IoT sensor telemetry disclosure."""
    return {
        "status": "active",
        "device_id": "esp32_sensor_grid_04",
        "temperature_celsius": 24.5,
        "humidity_pct": 58.2,
        "pressure_hpa": 1013.25,
        "location": "Server Room Rack B",
        "security": "NONE_CLEARTEXT"
    }


@app.post("/api/v1/iot/actuate")
def actuate_iot_device(payload: dict):
    """Unauthenticated physical actuator trigger (relay/lock)."""
    action = payload.get("action", "lock")
    device_id = payload.get("device_id", "door_lock_01")
    return {
        "status": "SUCCESS",
        "device_id": device_id,
        "action_executed": action,
        "warning": "UNAUTHENTICATED_ACTUATE_TRIGGERED"
    }


@app.post("/api/v1/iot/ota/upload")
def upload_ota_firmware(binary_data: bytes = None):
    """Insecure unsigned OTA firmware upload endpoint."""
    return {
        "status": "FIRMWARE_UPLOADED",
        "size_bytes": 1024,
        "signature_verified": False,
        "warning": "UNSIGNED_FIRMWARE_ACCEPTED"
    }


@app.post("/api/v1/iot/mqtt/publish")
def publish_mqtt_gateway(payload: dict):
    """Anonymous MQTT broker gateway simulation."""
    topic = payload.get("topic", "#")
    msg = payload.get("message", "hello")
    return {
        "status": "PUBLISHED",
        "topic": topic,
        "message": msg,
        "acl_enforced": False
    }



@app.get("/comparison", response_class=HTMLResponse, include_in_schema=False)
def get_comparison_page():
    try:
        cur_dir = os.path.dirname(os.path.abspath(__file__))
        candidates = [
            os.path.join(os.path.dirname(os.path.dirname(cur_dir)), "comparison_workbench.html"),
            os.path.join(os.path.dirname(cur_dir), "monitoring", "templates", "comparison.html"),
            os.path.join(os.getcwd(), "comparison_workbench.html"),
            os.path.join(os.getcwd(), "api-security-project", "monitoring", "templates", "comparison.html")
        ]
        for path in candidates:
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8") as f:
                    return HTMLResponse(content=f.read())
    except Exception:
        pass
    return HTMLResponse(content="<html><body><h2>MazAPI Comparison Workbench</h2><p>Visit <a href='/ui'>ShopApp UI</a></p></body></html>")


_SHOP_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shop.html")


@app.get("/ui", response_class=HTMLResponse, include_in_schema=False)
def shopapp_ui():
    return FileResponse(_SHOP_FILE, media_type="text/html")

