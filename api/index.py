import sys
import os

# Make the backend package importable when deployed as a Vercel serverless function
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app import app  # noqa: E402

handler = app  # Vercel uses `app` as the WSGI callable
