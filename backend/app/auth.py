import logging
import uuid
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.orm import Session

from app.database import get_db
from app.jwt_verifier import decode_supabase_jwt
from app.models.user import User
from app.schemas.user import TokenPayload

logger = logging.getLogger(__name__)

security = HTTPBearer(auto_error=False)


def decode_supabase_token(token: str) -> TokenPayload:
    try:
        payload = decode_supabase_jwt(token)
        email = payload.get("email")
        if not email:
            metadata = payload.get("user_metadata") or {}
            email = metadata.get("email")
        return TokenPayload(
            sub=payload.get("sub", ""),
            email=email,
            exp=payload.get("exp"),
        )
    except JWTError as exc:
        logger.warning("JWT verification failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from exc


def get_or_create_user(db: Session, token_payload: TokenPayload) -> User:
    user = db.query(User).filter(User.supabase_id == token_payload.sub).first()
    if user:
        return user

    if not token_payload.email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing email claim",
        )

    user = User(
        id=uuid.uuid4(),
        supabase_id=token_payload.sub,
        email=token_payload.email,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )

    token_payload = decode_supabase_token(credentials.credentials)
    return get_or_create_user(db, token_payload)


async def get_optional_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    db: Annotated[Session, Depends(get_db)],
) -> User | None:
    if credentials is None:
        return None
    try:
        token_payload = decode_supabase_token(credentials.credentials)
        return get_or_create_user(db, token_payload)
    except HTTPException:
        return None
