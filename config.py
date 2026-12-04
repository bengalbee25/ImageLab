import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

class Config:
    SECRET_KEY = os.environ.get("FLASK_SECRET_KEY", "dev-only-change-me")
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MiB upload limit
    JSON_SORT_KEYS = False
