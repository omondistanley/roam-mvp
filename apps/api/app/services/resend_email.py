"""Resend transactional email service."""
import logging
from typing import Optional
import httpx
from ..config import get_settings

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"


def _invite_html(params: dict) -> str:
    return f"""
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
      <h2 style="color:#7c3aed">{params['organizer']} invited you to {params['title']}</h2>
      <p style="font-size:16px;color:#374151">
        📅 {params.get('datetime_str', 'Time TBD')}<br>
        📍 {params.get('location', 'Location TBD')}
      </p>
      {f'<div style="background:#fdf2f8;border-left:4px solid #ec4899;padding:12px;margin:16px 0"><strong>Your task:</strong> {params["task"]}</div>' if params.get('task') else ''}
      <a href="{params['rsvp_link']}"
         style="display:inline-block;background:#7c3aed;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:16px">
        RSVP →
      </a>
      <p style="color:#9ca3af;font-size:12px;margin-top:24px">
        You received this because {params['organizer']} added you to a Roam plan.
      </p>
    </div>"""


def _time_changed_html(params: dict) -> str:
    return f"""
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
      <h2 style="color:#7c3aed">⏰ Time Update: {params['title']}</h2>
      <p>{params['organizer']} changed the time to <strong>{params['new_datetime']}</strong></p>
      <a href="{params['plan_link']}" style="color:#7c3aed">View plan →</a>
    </div>"""


def _cancelled_html(params: dict) -> str:
    return f"""
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
      <h2 style="color:#6b7280">😔 Plan Cancelled: {params['title']}</h2>
      <p>{params['organizer']} cancelled this plan.</p>
    </div>"""


def _removed_html(params: dict) -> str:
    return f"""
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
      <h2 style="color:#6b7280">You were removed from {params['title']}</h2>
      <p>{params['organizer']} removed you from this plan.</p>
    </div>"""


def _rsvp_confirmation_html(params: dict) -> str:
    going = params.get("response") == "yes"
    return f"""
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
      <h2 style="color:#7c3aed">{'🎉 You\'re going!' if going else '😔 Maybe next time'}</h2>
      <p>Your RSVP for <strong>{params['title']}</strong> has been recorded.</p>
      {f'<a href="{params["cal_link"]}" style="color:#7c3aed">Add to Google Calendar →</a>' if going and params.get('cal_link') else ''}
    </div>"""


_TEMPLATES = {
    "invite": ("You're invited to {title}", _invite_html),
    "time_changed": ("⏰ Time update: {title}", _time_changed_html),
    "cancelled": ("Plan cancelled: {title}", _cancelled_html),
    "removed": ("You were removed from {title}", _removed_html),
    "rsvp_confirmation": ("RSVP confirmed: {title}", _rsvp_confirmation_html),
}


async def send_email(
    to: str,
    template: str,
    params: dict,
) -> bool:
    settings = get_settings()
    if not settings.resend_api_key:
        logger.warning("RESEND_API_KEY not configured — skipping email")
        return False

    subject_template, html_fn = _TEMPLATES.get(template, ("Roam notification", lambda p: str(p)))
    subject = subject_template.format(**params)
    html = html_fn(params)

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                RESEND_URL,
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": settings.resend_from_email,
                    "to": [to],
                    "subject": subject,
                    "html": html,
                },
            )
        if resp.status_code >= 400:
            logger.warning("Resend error %d: %s", resp.status_code, resp.text)
            return False
        return True
    except Exception as exc:
        logger.error("Email send failed: %s", exc)
        return False
