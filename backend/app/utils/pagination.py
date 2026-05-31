import math
from typing import TypeVar

from sqlalchemy.orm import Query

T = TypeVar("T")


def paginate(query: Query[T], page: int = 1, page_size: int = 20) -> tuple[list[T], int, int]:
    page = max(1, page)
    page_size = min(max(1, page_size), 100)
    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return items, total, total_pages
