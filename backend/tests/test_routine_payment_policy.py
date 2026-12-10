"""HTTP enforcement leaves the historical accounting services and records intact."""
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from app.main import app
from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.enums import UserRole
from app.core.payment_policy import require_refund_payment, require_payment_change


@pytest.mark.parametrize("mode", ["CASH", "UPI", "BANK", "CARD", "CREDIT", "OTHER"])
@pytest.mark.parametrize("route,service,method,body", [
    ("/sales", "app.api.routes.sales.SaleService", "create", {"items": [{"product_variant_id": str(uuid4()), "quantity": 1}]}),
    ("/purchases/quick", "app.api.routes.purchases.PurchaseService", "quick_purchase", {"items": []}),
    (f"/customers/{uuid4()}/payments", "app.api.routes.customers.CustomerService", "add_payment", {"amount": "10"}),
    (f"/suppliers/{uuid4()}/payments", "app.api.routes.suppliers.SupplierService", "add_payment", {"amount": "10"}),
    ("/expenses", "app.api.routes.expenses.ExpenseService", "create_expense", {"category_id": str(uuid4()), "expense_date": "2020-06-15", "title": "Test expense", "amount": "10"}),
])
def test_routine_http_payment_policy(monkeypatch, mode, route, service, method, body):
    def reached(*args, **kwargs):
        raise HTTPException(418, "Routine payment passed policy")
    monkeypatch.setattr(service + "." + method, reached)
    user = SimpleNamespace(id=uuid4(), store_id=uuid4(), role=UserRole.OWNER, is_active=True)
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: SimpleNamespace()
    try:
        response = TestClient(app).post('/api/v1' + route, json={**body, "payment_mode": mode})
        assert response.status_code == (418 if mode in {"CASH", "UPI"} else 400), response.text
    finally:
        app.dependency_overrides.clear()


def test_historical_corrections_and_authorised_refunds_preserve_original_method():
    for mode in ["BANK", "CARD", "CREDIT", "OTHER"]:
        require_payment_change(mode, mode)
        require_refund_payment(mode, mode, SimpleNamespace(role=UserRole.OWNER))
        with pytest.raises(HTTPException):
            require_refund_payment(mode, mode, SimpleNamespace(role=UserRole.CASHIER))
        with pytest.raises(HTTPException):
            require_payment_change(mode, "CASH")
        require_refund_payment("UPI", mode, SimpleNamespace(role=UserRole.CASHIER))


def test_purchase_tender_is_separate_from_outstanding_balance():
    from decimal import Decimal
    from app.core.payment_policy import require_purchase_payment
    original = SimpleNamespace(payment_mode="CREDIT", amount_paid=Decimal(0))
    # Reviewing an unpaid historical invoice does not mark its balance as settled.
    require_purchase_payment(SimpleNamespace(payment_mode="CREDIT", amount_paid=Decimal(0)), original)
    with pytest.raises(HTTPException):
        require_purchase_payment(SimpleNamespace(payment_mode="CREDIT", amount_paid=Decimal(10)), original)
    require_purchase_payment(SimpleNamespace(payment_mode="CASH", amount_paid=Decimal(10)), original)
    require_purchase_payment(SimpleNamespace(payment_mode="UPI", amount_paid=Decimal(10)), original)
