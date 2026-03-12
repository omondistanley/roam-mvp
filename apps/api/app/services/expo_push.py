"""Expo Push Notifications — pure httpx, no SDK needed."""
import logging
import httpx

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"


async def send_push(
    token: str,
    title: str,
    body: str,
    data: dict | None = None,
) -> bool:
    if not token or not token.startswith("ExponentPushToken"):
        logger.debug("Skipping push — invalid token: %s", token)
        return False

    payload = {
        "to": token,
        "title": title,
        "body": body,
        "sound": "default",
    }
    if data:
        payload["data"] = data

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(EXPO_PUSH_URL, json=payload)
            result = resp.json()
            if result.get("data", {}).get("status") == "error":
                logger.warning("Push error for token %s: %s", token, result)
                return False
            return True
    except Exception as exc:
        logger.error("Push send failed: %s", exc)
        return False


async def send_push_batch(notifications: list[dict]) -> None:
    """Send multiple push notifications in a single batch request."""
    if not notifications:
        return
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            await client.post(EXPO_PUSH_URL, json=notifications)
    except Exception as exc:
        logger.error("Batch push failed: %s", exc)
