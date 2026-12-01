from pathlib import Path
from datetime import datetime, timezone
from uuid import uuid4
import json
from flask import Flask, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
DATA_DIR = ROOT / "data"
UPLOAD_DIR = ROOT / "uploads"
DB_FILE = DATA_DIR / "profiles.json"
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif"}

app = Flask(__name__, static_folder="static")
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

def read_profiles():
    DATA_DIR.mkdir(exist_ok=True)
    if not DB_FILE.exists():
        DB_FILE.write_text("[]", encoding="utf-8")
    try:
        return json.loads(DB_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return []

def write_profiles(profiles):
    DATA_DIR.mkdir(exist_ok=True)
    temp = DB_FILE.with_suffix(".tmp")
    temp.write_text(json.dumps(profiles, indent=2, ensure_ascii=False), encoding="utf-8")
    temp.replace(DB_FILE)

def clean_text(value, limit=500):
    return str(value or "").strip()[:limit]

def validate_profile(payload):
    name = clean_text(payload.get("name"), 80)
    email = clean_text(payload.get("email"), 120)
    if not name:
        return None, "Name is required."
    if email and ("@" not in email or "." not in email.split("@")[-1]):
        return None, "Please enter a valid email address."
    skills = payload.get("skills", [])
    if isinstance(skills, str):
        skills = [x.strip() for x in skills.split(",")]
    skills = [clean_text(x, 30) for x in skills if clean_text(x, 30)][:12]
    profile = {
        "name": name,
        "role": clean_text(payload.get("role"), 100),
        "bio": clean_text(payload.get("bio"), 600),
        "email": email,
        "location": clean_text(payload.get("location"), 100),
        "website": clean_text(payload.get("website"), 200),
        "linkedin": clean_text(payload.get("linkedin"), 200),
        "github": clean_text(payload.get("github"), 200),
        "image": clean_text(payload.get("image"), 500),
        "accent": clean_text(payload.get("accent"), 20) or "#7567f8",
        "skills": skills,
        "category": clean_text(payload.get("category"), 40) or "General",
    }
    return profile, None

@app.get("/")
def home():
    return send_from_directory(STATIC, "index.html")

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "Profile Studio API"})

@app.get("/api/profiles")
def get_profiles():
    profiles = read_profiles()
    query = clean_text(request.args.get("q"), 100).lower()
    category = clean_text(request.args.get("category"), 40).lower()
    if query:
        profiles = [p for p in profiles if query in " ".join([
            p.get("name", ""), p.get("role", ""), p.get("bio", ""),
            " ".join(p.get("skills", []))
        ]).lower()]
    if category and category != "all":
        profiles = [p for p in profiles if p.get("category", "").lower() == category]
    profiles.sort(key=lambda p: p.get("updated_at", ""), reverse=True)
    return jsonify(profiles)

@app.post("/api/profiles")
def create_profile():
    payload = request.get_json(silent=True) or {}
    profile, error = validate_profile(payload)
    if error:
        return jsonify({"error": error}), 400
    profiles = read_profiles()
    now = datetime.now(timezone.utc).isoformat()
    profile.update({"id": uuid4().hex[:12], "created_at": now, "updated_at": now})
    profiles.append(profile)
    write_profiles(profiles)
    return jsonify(profile), 201

@app.get("/api/profiles/<profile_id>")
def get_profile(profile_id):
    profile = next((p for p in read_profiles() if p["id"] == profile_id), None)
    if not profile:
        return jsonify({"error": "Profile not found."}), 404
    return jsonify(profile)

@app.put("/api/profiles/<profile_id>")
def update_profile(profile_id):
    payload = request.get_json(silent=True) or {}
    profile, error = validate_profile(payload)
    if error:
        return jsonify({"error": error}), 400
    profiles = read_profiles()
    for index, old in enumerate(profiles):
        if old["id"] == profile_id:
            profile.update({
                "id": profile_id,
                "created_at": old.get("created_at"),
                "updated_at": datetime.now(timezone.utc).isoformat()
            })
            profiles[index] = profile
            write_profiles(profiles)
            return jsonify(profile)
    return jsonify({"error": "Profile not found."}), 404

@app.delete("/api/profiles/<profile_id>")
def delete_profile(profile_id):
    profiles = read_profiles()
    remaining = [p for p in profiles if p["id"] != profile_id]
    if len(remaining) == len(profiles):
        return jsonify({"error": "Profile not found."}), 404
    write_profiles(remaining)
    return jsonify({"message": "Profile deleted."})

@app.post("/api/upload")
def upload_image():
    file = request.files.get("image")
    if not file or not file.filename:
        return jsonify({"error": "Choose an image first."}), 400
    filename = secure_filename(file.filename)
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Use PNG, JPG, JPEG, WEBP or GIF."}), 400
    UPLOAD_DIR.mkdir(exist_ok=True)
    saved_name = f"{uuid4().hex[:10]}_{filename}"
    file.save(UPLOAD_DIR / saved_name)
    return jsonify({"url": f"/uploads/{saved_name}"})

@app.get("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_DIR, filename)

@app.errorhandler(413)
def too_large(_error):
    return jsonify({"error": "Image is too large. Maximum size is 5 MB."}), 413

@app.errorhandler(404)
def not_found(_error):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Endpoint not found."}), 404
    return "Page not found", 404

if __name__ == "__main__":
    DATA_DIR.mkdir(exist_ok=True)
    UPLOAD_DIR.mkdir(exist_ok=True)
    if not DB_FILE.exists():
        DB_FILE.write_text("[]", encoding="utf-8")
    app.run(host="127.0.0.1", port=5000, debug=True)
