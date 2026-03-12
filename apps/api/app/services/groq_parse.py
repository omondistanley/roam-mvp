"""Stage 1: Parse natural language into structured idea fields."""
import json
import logging
from typing import Optional
from groq import AsyncGroq
from pydantic import BaseModel
from ..config import get_settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a smart planner assistant. Extract structured information from the user's plan idea.

Return ONLY a JSON object with these fields:
- refined_title: string (clean, concise plan title, max 60 chars)
- category: string (one of: food, culture, outdoor, fitness, home, travel)
- preference: string (one of: spontaneous, planned, romantic, group)
- estimated_minutes: integer (estimated duration)
- invitees: array of strings (@mentions or phone numbers found in text)
- specific_datetime: string or null (ISO 8601 if explicitly mentioned, else null)
- task_assignments: array of {"person": string, "task": string} from 'X does Y' patterns
- search_query: string (cleaned query for Google Places lookup, e.g. "ramen restaurant London")

Be concise. Do not add commentary."""


class ParsedIdea(BaseModel):
    refined_title: str
    category: str = "food"
    preference: str = "group"
    estimated_minutes: int = 120
    invitees: list[str] = []
    specific_datetime: Optional[str] = None
    task_assignments: list[dict] = []
    search_query: str = ""


async def parse_idea(raw_text: str) -> ParsedIdea:
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)

    response = await client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": raw_text},
        ],
        max_tokens=512,
        temperature=0.1,
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    data = json.loads(content)
    return ParsedIdea(**data)
