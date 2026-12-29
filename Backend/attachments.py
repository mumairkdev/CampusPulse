import base64
import os
from typing import Annotated

from pydantic import AfterValidator, Field

# Only expose these as img sources inside authenticated JSON responses.
SIGNATURES = {
    "data:image/png;base64": b"\x89PNG\r\n\x1a\n",
    "data:image/jpeg;base64": b"\xff\xd8\xff",
}
# A detail response can contain three report images and one repair image in base64.
HOSTED = os.getenv("VERCEL") == "1"
MAX_SIZE = 700 * 1024 if HOSTED else 3 * 1024 * 1024


def validate_image(value: str) -> str:
    prefix, _, encoded = value.partition(",")
    if prefix not in SIGNATURES:
        raise ValueError("Choose a PNG or JPEG image.")
    try:
        data = base64.b64decode(encoded, validate=True)
    except ValueError:
        raise ValueError("Invalid image encoding.") from None
    if len(data) > MAX_SIZE or not data.startswith(SIGNATURES[prefix]):
        limit = "700 KB" if HOSTED else "3 MB"
        raise ValueError(f"Choose a PNG or JPEG up to {limit}.")
    return value


ImageData = Annotated[str, Field(max_length=4 * MAX_SIZE // 3 + 32), AfterValidator(validate_image)]
