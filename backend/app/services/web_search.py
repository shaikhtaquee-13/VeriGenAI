
import logging
import os
from typing import Any, Dict, List

from dotenv import load_dotenv
from tavily import TavilyClient

load_dotenv()

logger = logging.getLogger(__name__)

_client = None


def get_tavily_client() -> TavilyClient:
    """Initialize and reuse the Tavily client."""
    global _client

    if _client is None:
        api_key = os.getenv("TAVILY_API_KEY")

        if not api_key:
            raise RuntimeError("TAVILY_API_KEY is missing.")

        _client = TavilyClient(api_key=api_key)

    return _client


def search_web(
    query: str,
    max_results: int = 5
) -> List[Dict[str, Any]]:
    """Retrieve web evidence using Tavily."""

    if not query or not query.strip():
        return []

    max_results = max(1, min(max_results, 10))

    try:
        client = get_tavily_client()

        response = client.search(
            query=query.strip(),
            search_depth="basic",
            max_results=max_results,
            include_answer=False,
            include_raw_content=False
        )

        results = []

        for item in response.get("results", []):
            results.append({
                "title": item.get("title", ""),
                "url": item.get("url", ""),
                "content": item.get("content", ""),
                "relevance": float(item.get("score", 0.0)),
                "published_at": item.get("published_date"),
            })

        return results

    except Exception as e:
        logger.exception("Tavily search failed")
        raise RuntimeError("Unable to retrieve web evidence.") from e
