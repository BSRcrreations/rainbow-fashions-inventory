from __future__ import annotations

from app.core.payment_policy import require_routine_payment, require_purchase_payment

from uuid import UUID

from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Query, Request, UploadFile, status
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_owner, require_purchase_staff, require_manager_or_owner
from app.database.session import get_db
from app.models.user import User
from app.schemas.purchase import (
    QuickPurchaseCreate, PurchaseReturnCreate, PurchaseReturnRead,
    PurchaseCancelRequest,
    PurchaseDetailRead,
    PurchaseFromDocumentCreate,
    PurchaseItemPatch,
    PurchaseItemClassificationPatch,
    PurchaseItemReview,
    PurchasePatch, PurchaseDraftSave,
    PurchaseRead,
    PurchaseReviewUpdate,
    PurchaseUploadResponse,
    PurchaseValidationRead,
    PurchaseDeleteCheckRequest,
    PurchaseDeleteRequest,
)
from app.services.destructive_action_service import DestructiveActionService
from app.services.purchase_service import PurchaseService


router = APIRouter(prefix="/purchases", tags=["Purchases"])


@router.post("/delete-check")
def check_purchase_delete(payload: PurchaseDeleteCheckRequest, request: Request, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    return DestructiveActionService(db).check_purchases(payload.purchase_ids, current_user, request.state.request_id)


@router.post("/delete")
def delete_purchases(payload: PurchaseDeleteRequest, request: Request, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    return DestructiveActionService(db).delete_purchases(payload.purchase_ids, payload.delete_password, request.headers.get("Idempotency-Key", ""), current_user, request.state.request_id, request.client.host if request.client else None)


@router.get("", response_model=list[PurchaseRead])
def list_purchases(search: Optional[str] = None, skip: int = 0, limit: int = 50, status_filter: Optional[str] = Query(default=None), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> list:
    return PurchaseService(db).list(current_user, skip, limit, status_filter, search)


@router.post("/upload", response_model=PurchaseUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_invoice(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_purchase_staff),
) -> PurchaseUploadResponse:
    return await PurchaseService(db).upload_invoice(file, current_user)


@router.post("/from-document", response_model=PurchaseUploadResponse, status_code=status.HTTP_201_CREATED)
def create_purchase_from_document(payload: PurchaseFromDocumentCreate, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseUploadResponse:
    return PurchaseService(db).create_from_document(payload.job_id, current_user)


@router.post("/quick", response_model=PurchaseRead, status_code=201)
def create_quick_purchase(payload: QuickPurchaseCreate, request: Request, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)):
    require_routine_payment(payload.payment_mode)
    return PurchaseService(db).quick_purchase(payload, current_user, request.headers.get("Idempotency-Key", ""))


@router.put("/{purchase_id}/quick", response_model=PurchaseRead)
def update_quick_purchase(purchase_id: UUID, payload: QuickPurchaseCreate, request: Request, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)):
    require_routine_payment(payload.payment_mode)
    return PurchaseService(db).quick_purchase(payload, current_user, request.headers.get("Idempotency-Key", ""), purchase_id)


@router.post("/{purchase_id}/attachment", response_model=PurchaseRead)
@router.post("/{purchase_id}/photo", response_model=PurchaseRead)
async def attach_purchase_photo(purchase_id: UUID, file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)):
    return await PurchaseService(db).attach_photo(purchase_id, file, current_user)


@router.get("/{purchase_id}/returns", response_model=list[PurchaseReturnRead])
def purchase_returns(purchase_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)):
    return PurchaseService(db).list_returns(purchase_id, current_user)


@router.post("/{purchase_id}/returns", response_model=PurchaseReturnRead, status_code=201)
def return_purchase(purchase_id: UUID, payload: PurchaseReturnCreate, request: Request, db: Session = Depends(get_db), current_user: User = Depends(require_manager_or_owner)):
    return PurchaseService(db).create_return(purchase_id, payload, current_user, request.headers.get("Idempotency-Key", ""))


@router.get("/{purchase_id}", response_model=PurchaseDetailRead)
def get_purchase(purchase_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> PurchaseDetailRead:
    return PurchaseService(db).detail(purchase_id, current_user)


@router.get("/{purchase_id}/document")
def get_purchase_document(purchase_id: UUID, download: bool = False, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> FileResponse:
    uploaded = PurchaseService(db).invoice_file(purchase_id, current_user)
    return FileResponse(
        path=Path(uploaded.storage_path),
        media_type=uploaded.content_type,
        filename=uploaded.original_filename if download else None,
        content_disposition_type="attachment" if download else "inline",
    )


@router.get("/{purchase_id}/document/preview")
def get_purchase_document_preview(purchase_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> Response:
    return Response(content=PurchaseService(db).invoice_preview(purchase_id, current_user), media_type="image/jpeg")


@router.patch("/{purchase_id}", response_model=PurchaseRead)
def patch_purchase(purchase_id: UUID, payload: PurchasePatch, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseRead:
    original = PurchaseService(db).get(purchase_id, current_user)
    require_purchase_payment(payload, original)
    return PurchaseService(db).patch(purchase_id, payload, current_user)


@router.post("/{purchase_id}/validate", response_model=PurchaseValidationRead)
def validate_purchase(purchase_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseValidationRead:
    return PurchaseService(db).validate(purchase_id, current_user)


@router.post("/{purchase_id}/cancel", response_model=PurchaseRead)
def cancel_purchase(purchase_id: UUID, payload: PurchaseCancelRequest, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseRead:
    return PurchaseService(db).cancel(purchase_id, payload.reason, payload.version, current_user)


@router.post("/{purchase_id}/items", response_model=PurchaseRead)
def add_purchase_item(purchase_id: UUID, payload: PurchaseItemReview, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseRead:
    return PurchaseService(db).add_item(purchase_id, payload, current_user)


@router.patch("/{purchase_id}/items/classification", response_model=PurchaseRead)
def patch_purchase_item_classification(purchase_id: UUID, payload: PurchaseItemClassificationPatch, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseRead:
    return PurchaseService(db).patch_item_classification(purchase_id, payload, current_user)


@router.patch("/{purchase_id}/items/{item_id}", response_model=PurchaseRead)
def patch_purchase_item(purchase_id: UUID, item_id: UUID, payload: PurchaseItemPatch, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseRead:
    return PurchaseService(db).patch_item(purchase_id, item_id, payload, current_user)


@router.delete("/{purchase_id}/items/{item_id}", response_model=PurchaseRead)
def delete_purchase_item(purchase_id: UUID, item_id: UUID, version: Optional[int] = Query(default=None), db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)) -> PurchaseRead:
    return PurchaseService(db).delete_item(purchase_id, item_id, version, current_user)


@router.put("/{purchase_id}/review", response_model=PurchaseRead)
def update_purchase_review(
    purchase_id: UUID,
    payload: PurchaseReviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_purchase_staff),
):
    return PurchaseService(db).update_review(purchase_id, payload, current_user)


@router.post("/{purchase_id}/confirm", response_model=PurchaseRead)
def confirm_purchase(
    purchase_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_purchase_staff),
):
    original = PurchaseService(db).get(purchase_id, current_user)
    if original.status.value != "CONFIRMED" and original.amount_paid > 0:
        require_routine_payment(original.payment_mode)
    return PurchaseService(db).confirm(purchase_id, current_user)


@router.put("/{purchase_id}/draft", response_model=PurchaseRead)
def save_complete_draft(purchase_id: UUID, payload: PurchaseDraftSave, request: Request, db: Session = Depends(get_db), current_user: User = Depends(require_purchase_staff)):
    original = PurchaseService(db).get(purchase_id, current_user)
    require_purchase_payment(payload.header, original)
    return PurchaseService(db).save_complete_draft(purchase_id, payload, current_user, request.headers.get("Idempotency-Key"))
