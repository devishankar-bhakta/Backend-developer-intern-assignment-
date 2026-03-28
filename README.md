# Backend_assignment - Backend Developer Assignment

This project is a scalable, secure, and fully functional API built with FastAPI, integrated with a sleek vanilla JavaScript frontend.

## 🚀 Setup & Installation

1. Create a virtual environment and install dependencies:
```bash
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
```

2. Run the application:
```bash
cd backend
fastapi dev main.py --reload
```

3. Access the Application:
- **Frontend UI:** `http://127.0.0.1:8000`
- **Swagger Documentation:** `http://127.0.0.1:8000/docs`

## 🛡️ Security Practices
- **JWT Token Handling:** Access tokens are cryptographically signed using HS256 (`python-jose`) and verified through modular dependency injection on protected endpoints.
- **Hashing:** Native `bcrypt` is used to firmly hash passwords before database storage, completely preventing plaintext leaks.
- **Input Validation:** All incoming requests are strictly sanitized and validated using rigorous Pydantic schemas. Invalid payloads automatically throw `422 Unprocessable Entity` errors.
- **Role-Based Access Control (RBAC):** Administrative routes (like task deletion) are protected by a strict admin-only verification dependency.

## 📈 Scalability Note & Deployment Readiness
This architecture is currently structured with modularity in mind (separating `database.py`, `models.py`, `security.py`, and `schemas.py`) to easily support future `APIRouter` module separation when the codebase grows.

**Future Strategies for High Traffic Limits:**
1. **Caching (Redis):** Frequently accessed queries (like global read lists) should be offloaded to an in-memory Redis cache to dramatically lower database load.
2. **Database Migration:** The existing SQLAlchemy ORM allows for a seamless `DATABASE_URL` swap from the local development SQLite engine to a production PostgreSQL database to support high concurrent I/O.
3. **Microservices & Load Balancing:** The application should be containerized using Docker and deployed behind a load balancer (like NGINX or AWS ALB) to distribute heavy algorithmic processing across multiple horizontally-scaled Uvicorn worker instances.
