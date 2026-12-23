import os
from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

import config
from routes.analytics import analytics_bp
from routes.auth import auth_bp
from routes.flashcards import flashcards_bp
from routes.materials import materials_bp
from routes.quizzes import quizzes_bp
from routes.scheduler import scheduler_bp
from routes.settings import settings_bp


def create_app() -> Flask:
    app = Flask(__name__, static_folder=None)
    app.secret_key = config.SECRET_KEY
    app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # 16 MB uploads
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    app.config["SESSION_COOKIE_HTTPONLY"] = True

    configured_origins = [
        origin.strip()
        for origin in os.environ.get("CORS_ORIGINS", "").split(",")
        if origin.strip()
    ]
    allowed_origins = list(dict.fromkeys([
        "https://study-ai-987.web.app",
        "https://study-ai-987.firebaseapp.com",
        "https://study-ai-x2wk.onrender.com",
        *configured_origins,
    ]))
    CORS(
        app,
        origins=allowed_origins,
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "ngrok-skip-browser-warning"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(materials_bp)
    app.register_blueprint(flashcards_bp)
    app.register_blueprint(quizzes_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(scheduler_bp)
    app.register_blueprint(settings_bp)

    @app.get("/api/health")
    def health():
        return jsonify({
            "status": "ok",
            "groq_live": config.is_groq_live(),
            "ai_mode": "groq" if config.is_groq_live() else "demo",
            "default_model": config.DEFAULT_GROQ_MODEL,
            "storage_backend": config.STORAGE_BACKEND,
        })

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def serve_frontend(path: str):
        if path.startswith("api/"):
            return jsonify({"error": "API endpoint not found."}), 404
        dist = Path(config.FRONTEND_DIST)
        if not dist.exists():
            return jsonify({
                "status": "Study AI API running",
                "note": "Frontend build not found at frontend/dist. Run 'npm run build' inside frontend/.",
            }), 200
        candidate = dist / path
        if path and candidate.is_file():
            return send_from_directory(str(dist), path)
        return send_from_directory(str(dist), "index.html")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=config.PORT, debug=config.DEBUG)
