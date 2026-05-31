import pytest
from decimal import Decimal

from app.services.risk_service import RiskAnalysisService
from app.services.procurement_service import ProcurementService


class MockSupplier:
    def __init__(self, name, reliability_score, lead_time_days, id="test-id"):
        self.id = id
        self.name = name
        self.reliability_score = Decimal(str(reliability_score))
        self.lead_time_days = lead_time_days
        self.country = "USA"
        self.email = "test@example.com"


def test_analyze_supplier_low_risk():
    supplier = MockSupplier("Reliable Co", 95, 5)
    result = RiskAnalysisService.analyze_supplier(supplier)
    assert result["risk_category"] == "low"
    assert result["risk_score"] < 30


def test_analyze_supplier_high_risk():
    supplier = MockSupplier("Risky Co", 40, 25)
    result = RiskAnalysisService.analyze_supplier(supplier)
    assert result["risk_category"] == "high"
    assert result["risk_score"] >= 60


def test_select_supplier_prefers_reliable():
    suppliers = [
        MockSupplier("Slow Co", 90, 30, "1"),
        MockSupplier("Fast Co", 85, 5, "2"),
    ]
    best = ProcurementService._select_supplier(suppliers, {})
    assert best.name == "Fast Co"


def test_select_supplier_empty():
    assert ProcurementService._select_supplier([], {}) is None
