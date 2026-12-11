import re
import math
from typing import List


# ── UNCERTAINTY MARKERS ──────────────────────────────────────────────────────
UNCERTAINTY_MARKERS = [
    "may", "might", "could", "possibly", "perhaps", "sometimes",
    "often", "usually", "generally", "reportedly", "allegedly",
    "some", "many", "few", "uncertain", "unclear", "believed",
    "thought to", "seems", "appears", "likely", "unlikely",
    "around", "approximately", "about", "roughly",
    "probably", "suggests", "indicates", "maybe"
]


# ── SENTENCE SPLITTING (IMPROVED) ────────────────────────────────────────────
def split_into_sentences(text: str) -> List[str]:
    """
    Split text into sentences using punctuation boundaries.
    Handles edge cases like numbered lists and noise.
    """
    if not text:
        return []

    text = re.sub(r'\s+', ' ', text.strip())

    # Split sentences
    raw = re.split(r'(?<=[.!?])\s+', text)

    sentences = []
    for s in raw:
        s = s.strip()

        # ❌ skip empty
        if not s:
            continue

        # ❌ remove list markers like "1." or "2)"
        if re.match(r'^\d+[\.\)]$', s):
            continue

        # ❌ remove very short fragments
        if len(s.split()) < 4:
            continue

        sentences.append(s)

    return sentences


# ── UNCERTAINTY DETECTION (IMPROVED) ─────────────────────────────────────────
def contains_uncertainty(text: str) -> bool:
    """
    Detect uncertainty/hedging language using regex.
    More accurate word boundary handling.
    """
    if not text:
        return False

    lower = text.lower()

    for marker in UNCERTAINTY_MARKERS:
        if re.search(rf"\b{re.escape(marker)}\b", lower):
            return True

    return False


# ── CLAMP FUNCTION (SAFE) ────────────────────────────────────────────────────
def clamp(value: float, lo: int = 0, hi: int = 100) -> int:
    """
    Clamp numeric value between bounds and return int.
    Handles invalid values safely.
    """
    try:
        return int(max(lo, min(hi, value)))
    except Exception:
        return lo


# ── COSINE SIMILARITY (IMPROVED) ─────────────────────────────────────────────
def cosine_similarity(vec1: List[float], vec2: List[float]) -> float:
    """
    Compute cosine similarity between two vectors.
    Includes safety checks.
    """
    if not vec1 or not vec2:
        return 0.0

    if len(vec1) != len(vec2):
        return 0.0

    try:
        dot_product = sum(a * b for a, b in zip(vec1, vec2))
        magnitude1 = math.sqrt(sum(a * a for a in vec1))
        magnitude2 = math.sqrt(sum(b * b for b in vec2))

        if magnitude1 == 0 or magnitude2 == 0:
            return 0.0

        return dot_product / (magnitude1 * magnitude2)

    except Exception:
        return 0.0