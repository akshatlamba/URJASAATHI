"""
Pluggable External Integration Adapter Interfaces (Future Production Points).

Honestly reports NOT_CONFIGURED when external credentials are absent.
NEVER fabricates live SMS delivery, SCADA telemetry, OMS feeds, or billing sync.
"""

from __future__ import annotations

import os
from typing import Any


def get_integrations_status() -> dict[str, Any]:
    sms_provider = os.getenv("SMS_GATEWAY_PROVIDER", "demo").strip().lower()
    sms_configured = sms_provider in {"msg91", "twilio", "nic"} and bool(os.getenv("SMS_GATEWAY_API_KEY"))

    scada_configured = bool(os.getenv("DISCOM_SCADA_URL") and os.getenv("DISCOM_SCADA_TOKEN"))
    oms_configured = bool(os.getenv("DISCOM_OMS_URL") and os.getenv("DISCOM_OMS_TOKEN"))
    billing_configured = bool(os.getenv("DISCOM_BILLING_URL") and os.getenv("DISCOM_BILLING_TOKEN"))

    return {
        "notice": "External utility and SMS integrations are optional future connection points. None are required for local prototype operation.",
        "integrations": [
            {
                "id": "sms_otp_gateway",
                "name": "SMS OTP Gateway",
                "provider": sms_provider if sms_configured else "demo_local_only",
                "status": "CONFIGURED" if sms_configured else "NOT_CONFIGURED",
                "env_vars": ["SMS_GATEWAY_PROVIDER", "SMS_GATEWAY_API_KEY", "SMS_SENDER_ID"],
            },
            {
                "id": "discom_scada",
                "name": "DISCOM SCADA Feeder Telemetry",
                "provider": "adapter_interface",
                "status": "CONFIGURED" if scada_configured else "NOT_CONFIGURED",
                "env_vars": ["DISCOM_SCADA_URL", "DISCOM_SCADA_TOKEN"],
            },
            {
                "id": "discom_oms",
                "name": "DISCOM Outage Management System (OMS)",
                "provider": "adapter_interface",
                "status": "CONFIGURED" if oms_configured else "NOT_CONFIGURED",
                "env_vars": ["DISCOM_OMS_URL", "DISCOM_OMS_TOKEN"],
            },
            {
                "id": "discom_billing",
                "name": "DISCOM Consumer & Billing Master",
                "provider": "adapter_interface",
                "status": "CONFIGURED" if billing_configured else "NOT_CONFIGURED",
                "env_vars": ["DISCOM_BILLING_URL", "DISCOM_BILLING_TOKEN"],
            },
        ],
    }
