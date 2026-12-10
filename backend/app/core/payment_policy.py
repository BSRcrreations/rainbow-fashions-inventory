"""Payment policy for routine HTTP writes; historical accounting stays readable."""
from app.core.exceptions import bad_request, forbidden
from app.models.enums import UserRole

ROUTINE_PAYMENT_MODES = {"CASH", "UPI"}


def require_routine_payment(mode: str | None) -> None:
    if mode not in ROUTINE_PAYMENT_MODES:
        raise bad_request("Choose Cash or UPI for a new payment.")


def require_refund_payment(mode, original_mode, user):
    if mode in ROUTINE_PAYMENT_MODES:
        return
    if mode != original_mode:
        raise bad_request("Choose Cash or UPI, or retain the original historical refund method.")
    if user.role not in (UserRole.OWNER, UserRole.MANAGER):
        raise forbidden("Ask an owner or manager to handle a historical payment refund.")


def require_payment_change(mode, original_mode):
    if mode is not None and mode != original_mode:
        require_routine_payment(mode)


def require_purchase_payment(payload, original):
    require_payment_change(payload.payment_mode, original.payment_mode)
    if payload.amount_paid is not None and payload.amount_paid > original.amount_paid:
        require_routine_payment(payload.payment_mode or original.payment_mode)
