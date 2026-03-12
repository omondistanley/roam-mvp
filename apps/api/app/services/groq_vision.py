"""Groq Vision: classify reel thumbnail using llama-4-scout-17b."""
import json
import logging
from typing import Optional
from groq import AsyncGroq
from pydantic import BaseModel
from ..config import get_settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a visual activity classifier. Analyse this image (a TikTok/Instagram reel thumbnail) and caption.

Return ONLY a JSON object with:
- activity_hint: string (one of: food, outdoor, nightlife, fitness, travel, art, shopping, home, other)
- location_hint: string or null (place name if visually identifiable, e.g. "Paris Eiffel Tower", "Tokyo ramen shop")
- description: string (1-sentence description of what the activity is, max 80 chars)"""


class VisionResult(BaseModel):
    activity_hint: str = "other"
    location_hint: Optional[str] = None
    description: str = ""


async def classify_reel_thumbnail(thumbnail_url: str, caption: str = "") -> VisionResult:
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)

    response = await client.chat.completions.create(
        model="llama-4-scout-17b-16e-instruct",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": [
                    {"type": "image_url", "image_url": {"url": thumbnail_url}},
                    {"type": "text", "text": f"Caption: {caption}" if caption else "No caption provided."},
                ],
            },
        ],
        temperature=0.1,
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    data = json.loads(content)
    return VisionResult(**data)
