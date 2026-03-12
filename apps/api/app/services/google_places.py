"""Google Places Text Search and geocoding."""
import logging
from typing import Optional
import httpx
from pydantic import BaseModel
from ..config import get_settings

logger = logging.getLogger(__name__)

PLACES_TEXT_SEARCH_URL = "https://maps.googleapis.com/maps/api/place/textsearch/json"
PLACES_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"


class PlaceResult(BaseModel):
    name: str
    address: str
    lat: float
    lng: float
    place_id: str
    opening_hours: Optional[dict] = None


async def search_place(query: str) -> Optional[PlaceResult]:
    if not query:
        return None
    settings = get_settings()
    if not settings.google_maps_api_key:
        logger.warning("GOOGLE_MAPS_API_KEY not configured")
        return None

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(
            PLACES_TEXT_SEARCH_URL,
            params={"query": query, "key": settings.google_maps_api_key},
        )
        data = resp.json()

    if data.get("status") != "OK" or not data.get("results"):
        logger.info("Places search no results for query: %s", query)
        return None

    result = data["results"][0]
    loc = result["geometry"]["location"]
    return PlaceResult(
        name=result.get("name", ""),
        address=result.get("formatted_address", ""),
        lat=loc["lat"],
        lng=loc["lng"],
        place_id=result.get("place_id", ""),
        opening_hours=result.get("opening_hours"),
    )
