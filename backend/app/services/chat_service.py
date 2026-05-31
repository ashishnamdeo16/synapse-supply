import logging
from uuid import UUID

from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.inventory import InventoryItem
from app.models.recommendation import Recommendation
from app.models.supplier import Supplier
from app.services.risk_service import RiskAnalysisService

logger = logging.getLogger(__name__)
settings = get_settings()

_chroma_client = None
_chroma_collection = None


def _get_chroma_collection():
    global _chroma_client, _chroma_collection
    if _chroma_collection is not None:
        return _chroma_collection
    try:
        import chromadb

        _chroma_client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
        _chroma_collection = _chroma_client.get_or_create_collection(
            name="synapse_supply",
            metadata={"hnsw:space": "cosine"},
        )
        return _chroma_collection
    except Exception as exc:
        logger.warning("ChromaDB unavailable: %s", exc)
        return None


class ChatService:
    @staticmethod
    def index_user_data(db: Session, user_id: UUID):
        collection = _get_chroma_collection()
        if not collection:
            return

        user_prefix = str(user_id)
        inventory = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        recommendations = (
            db.query(Recommendation)
            .filter(Recommendation.user_id == user_id)
            .order_by(Recommendation.created_at.desc())
            .limit(20)
            .all()
        )

        documents = []
        metadatas = []
        ids = []

        for item in inventory:
            doc = (
                f"Product: {item.product_name}, SKU: {item.sku}, "
                f"Quantity: {item.quantity}, Reorder Point: {item.reorder_point}, "
                f"Category: {item.category}, Unit Cost: ${item.unit_cost}"
            )
            documents.append(doc)
            metadatas.append({"type": "inventory", "user_id": user_prefix})
            ids.append(f"{user_prefix}_inv_{item.id}")

        for s in suppliers:
            risk = RiskAnalysisService.analyze_supplier(s)
            doc = (
                f"Supplier: {s.name}, Country: {s.country}, "
                f"Reliability: {s.reliability_score}%, Lead Time: {s.lead_time_days} days, "
                f"Risk Score: {risk['risk_score']}, Risk Category: {risk['risk_category']}"
            )
            documents.append(doc)
            metadatas.append({"type": "supplier", "user_id": user_prefix})
            ids.append(f"{user_prefix}_sup_{s.id}")

        for r in recommendations:
            doc = (
                f"Recommendation: Order {r.purchase_quantity} units of {r.product_name}, "
                f"Cost: ${r.estimated_cost}, Supplier: {r.preferred_supplier}, "
                f"Risk: {r.risk_category}"
            )
            documents.append(doc)
            metadatas.append({"type": "recommendation", "user_id": user_prefix})
            ids.append(f"{user_prefix}_rec_{r.id}")

        if documents:
            try:
                collection.upsert(documents=documents, metadatas=metadatas, ids=ids)
            except Exception as exc:
                logger.warning("ChromaDB upsert failed: %s", exc)

    @staticmethod
    def _retrieve_context(db: Session, user_id: UUID, query: str) -> tuple[str, list[str]]:
        collection = _get_chroma_collection()
        sources = []

        if collection:
            try:
                ChatService.index_user_data(db, user_id)
                results = collection.query(
                    query_texts=[query],
                    n_results=5,
                    where={"user_id": str(user_id)},
                )
                if results and results["documents"]:
                    docs = results["documents"][0]
                    sources = docs
                    return "\n".join(docs), sources
            except Exception as exc:
                logger.warning("ChromaDB query failed: %s", exc)

        return ChatService._build_context_fallback(db, user_id), []

    @staticmethod
    def _build_context_fallback(db: Session, user_id: UUID) -> str:
        inventory = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        low_stock = [i for i in inventory if i.quantity <= i.reorder_point]
        high_risk = [s for s in suppliers if s.reliability_score < 70]

        context = "INVENTORY DATA:\n"
        for i in inventory[:20]:
            context += f"- {i.product_name}: {i.quantity} units (reorder at {i.reorder_point})\n"
        context += "\nSUPPLIERS:\n"
        for s in suppliers[:20]:
            context += f"- {s.name}: {s.reliability_score}% reliability, {s.lead_time_days}d lead time\n"
        context += f"\nLow stock items: {len(low_stock)}\n"
        context += f"High risk suppliers: {len(high_risk)}\n"
        return context

    @staticmethod
    def chat(db: Session, user_id: UUID, message: str) -> tuple[str, list[str]]:
        context, sources = ChatService._retrieve_context(db, user_id, message)

        if not settings.groq_api_key:
            return ChatService._rule_based_response(db, user_id, message), sources

        try:
            from langchain_groq import ChatGroq
            from langchain.schema import HumanMessage, SystemMessage

            llm = ChatGroq(
                model="llama-3.3-70b-versatile",
                groq_api_key=settings.groq_api_key,
                temperature=0.4,
            )
            system_prompt = (
                "You are SynapseSupply AI Assistant, an expert supply chain advisor. "
                "Answer questions about inventory, suppliers, demand forecasts, and procurement. "
                "Use the provided context data. Be concise and actionable.\n\n"
                f"CONTEXT:\n{context}"
            )
            response = llm.invoke([
                SystemMessage(content=system_prompt),
                HumanMessage(content=message),
            ])
            return response.content, sources
        except Exception as exc:
            logger.warning("LLM chat failed: %s", exc)
            return ChatService._rule_based_response(db, user_id, message), sources

    @staticmethod
    def _rule_based_response(db: Session, user_id: UUID, message: str) -> str:
        msg = message.lower()
        inventory = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()

        if "risky" in msg or "risk" in msg:
            risky = [s for s in suppliers if s.reliability_score < 70]
            if not risky:
                return "No high-risk suppliers detected. All suppliers have reliability scores above 70%."
            lines = ["High-risk suppliers:\n"]
            for s in risky:
                lines.append(f"- {s.name} ({s.country}): {s.reliability_score}% reliability")
            return "\n".join(lines)

        if "reorder" in msg or "inventory" in msg:
            low = [i for i in inventory if i.quantity <= i.reorder_point]
            if not low:
                return "All inventory items are above their reorder points."
            lines = ["Items that should be reordered:\n"]
            for i in low:
                needed = i.reorder_point * 2 - i.quantity
                lines.append(f"- {i.product_name}: current {i.quantity}, reorder ~{max(needed, 0)} units")
            return "\n".join(lines)

        if "demand" in msg or "forecast" in msg:
            return (
                f"You have {len(inventory)} inventory items tracked. "
                "Run the AI Agents workflow to generate demand forecasts with confidence scores."
            )

        if "supplier" in msg or "choose" in msg:
            if not suppliers:
                return "No suppliers configured. Add suppliers in the Suppliers page."
            best = max(suppliers, key=lambda s: float(s.reliability_score) - s.lead_time_days * 0.5)
            return (
                f"Recommended supplier: {best.name} ({best.country}) with "
                f"{best.reliability_score}% reliability and {best.lead_time_days}-day lead time."
            )

        return (
            "I can help with supplier risk, inventory reorders, demand forecasts, and supplier selection. "
            "Try asking: 'Which suppliers are risky?' or 'What inventory should be reordered?'"
        )
