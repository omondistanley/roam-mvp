"""Natural language command bar: parse command into action JSON."""
import json
import logging
from groq import AsyncGroq
from pydantic import BaseModel
from ..config import get_settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a plan management assistant. The user is issuing a natural language command to manage their plan.

Given the current plan state and the user command, return ONLY a JSON object with:
- action: one of [remove_person, update_time, add_person, cancel_plan, update_status, show_ai_data, update_notes, no_op]
- username: string (if applicable)
- role: string (if applicable, e.g. "collaborator" or "viewer")
- new_time: ISO 8601 string (if action=update_time)
- status: string (if action=update_status, one of: saved, planned, done, cancelled)
- notes: string (if action=update_notes)
- message: string (human-readable confirmation, max 60 chars)

Examples:
- "take @sam off" → {"action": "remove_person", "username": "@sam", "message": "Removed @sam"}
- "change to 8pm" → {"action": "update_time", "new_time": "2026-03-14T20:00:00", "message": "Time updated to 8pm"}
- "add @maya as collab" → {"action": "add_person", "username": "@maya", "role": "collaborator", "message": "Added @maya as collaborator"}
- "cancel this" → {"action": "cancel_plan", "message": "Plan cancelled"}
- "mark done" → {"action": "update_status", "status": "done", "message": "Plan marked as done"}"""


class CommandAction(BaseModel):
    action: str
    username: str | None = None
    role: str | None = None
    new_time: str | None = None
    status: str | None = None
    notes: str | None = None
    message: str = ""


async def parse_command(command_text: str, plan_context: dict) -> CommandAction:
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)

    user_msg = f"Plan context: {json.dumps(plan_context)}\n\nCommand: {command_text}"

    response = await client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_msg},
        ],
        temperature=0.0,
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    data = json.loads(content)
    return CommandAction(**data)
