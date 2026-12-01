# Profile Studio — User Profile Card Generator

A polished full-stack portfolio-style profile manager built with **Python Flask + HTML + CSS + JavaScript**. It expands the internship brief into a practical project that can be demonstrated in interviews.

## Features
- Dashboard with profile totals, category count, and recent activity
- Create, preview, edit, view and delete profiles
- Profile image upload (up to 5 MB) or external image URL
- Search profiles by name, role, bio or skills
- Filter by category
- Persistent storage using a local JSON database
- Download a profile as a standalone HTML card
- Responsive layout, dark/light theme, toast notifications
- REST API with validation and useful error responses

## Requirements
- Python 3.9+
- Internet is not required after Flask is installed.

## Run on Windows
1. Extract the ZIP.
2. Open the extracted `profile_studio_project` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `run_windows.bat`, or type:

```bash
py -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
python app.py
```

5. Open **http://127.0.0.1:5000** in your browser.

## Run on macOS / Linux
```bash
chmod +x run_mac_linux.sh
./run_mac_linux.sh
```
Then open http://127.0.0.1:5000.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check server |
| GET | `/api/profiles` | List profiles |
| GET | `/api/profiles?q=maya` | Search profiles |
| GET | `/api/profiles/<id>` | Get one profile |
| POST | `/api/profiles` | Create profile |
| PUT | `/api/profiles/<id>` | Update profile |
| DELETE | `/api/profiles/<id>` | Delete profile |
| POST | `/api/upload` | Upload profile image |

### Example POST body
```json
{
  "name": "Alex Johnson",
  "role": "UI/UX Designer",
  "bio": "I enjoy building useful digital experiences.",
  "email": "alex@example.com",
  "location": "Hyderabad, India",
  "category": "Design",
  "skills": ["Figma", "HTML", "CSS"],
  "image": "https://example.com/avatar.jpg"
}
```

## Project structure
```text
profile_studio_project/
├── app.py
├── requirements.txt
├── run_windows.bat
├── run_mac_linux.sh
├── README.md
├── data/
│   └── profiles.json
├── uploads/
└── static/
    ├── index.html
    ├── styles.css
    └── app.js
```

## Interview explanation
**Problem:** People need a simple way to create and manage consistent digital profile cards.

**Solution:** The frontend collects profile details and sends them to Flask using HTTP POST. Flask validates the data, assigns a unique ID and timestamp, and saves it in JSON storage. The frontend fetches the saved profiles through GET requests and renders them as responsive cards. PUT and DELETE handle editing and removal.

**Concepts demonstrated:** REST APIs, HTTP methods, JSON, frontend/backend communication, form validation, file uploads, CRUD operations, responsive UI, and persistent local storage.

## Notes
- This is a local learning/demo application. JSON storage is suitable for a small portfolio project; a production multi-user deployment should use a database such as PostgreSQL and add authentication, authorization, CSRF protection, rate limiting and secure deployment settings.
- Uploaded files are stored in `uploads/`; profile records are stored in `data/profiles.json`.
- Keep the `data/` and `uploads/` folders when moving the project if you want to retain saved profiles and images.
