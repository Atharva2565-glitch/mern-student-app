# MERN Student App

A full-stack student management app: a React frontend talks to an Express + MongoDB backend through a REST API, with complete **create, read, update and delete** for student records.

![MERN Student App — portfolio card](docs/card-screenshot.png)

> Originally built as a college practical (Practical 8 — deploying a full-stack MERN app), then completed into a real CRUD application: students are stored in MongoDB (no hardcoded data), and the UI supports adding, editing and deleting records with loading, error and empty states.

## Features

- **List** students from MongoDB (`GET /api/students`)
- **Add** a student via the form (`POST /api/students`)
- **Edit** inline — the form pre-fills, then `PUT /api/students/:id`
- **Delete** with confirmation (`DELETE /api/students/:id`)
- Validation on client and server (required name/course, Mongo ObjectId checks, 400/404 handling)
- Loading, error and empty states in the UI
- Environment-based config (`.env.example` provided for both sides)

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Config | dotenv, CORS |

## Project Structure

```
mern-student-app/
├── backend/
│   ├── models/
│   │   └── Student.js        # Mongoose schema (name, course)
│   ├── routes/
│   │   └── studentRoutes.js  # CRUD endpoints
│   ├── server.js             # Express app + MongoDB connection
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.jsx           # UI: list + add/edit form
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## Run Locally

**Prerequisites:** Node.js + npm, and MongoDB running locally or a MongoDB Atlas connection string.

### Backend (terminal 1)
```bash
cd backend
cp .env.example .env   # then set MONGO_URI (and PORT if you like)
npm install
npm start              # or: npm run dev
```
Backend runs on `http://localhost:5000` — test: `http://localhost:5000/api/students` (starts as an empty list; add students from the UI).

### Frontend (terminal 2)
```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:5000
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/students` | List all students (newest first) |
| `POST` | `/api/students` | Create a student — body `{ "name": "...", "course": "..." }` → `201` |
| `PUT` | `/api/students/:id` | Update a student → `200`, or `404` if not found |
| `DELETE` | `/api/students/:id` | Delete a student → `200`, or `404` if not found |

Errors are JSON: `{ "message": "..." }` with `400` for invalid input/ids and `500` for server errors.

Example:
```bash
curl -X POST http://localhost:5000/api/students \
  -H "Content-Type: application/json" \
  -d '{"name":"Amit","course":"BCA"}'
```

## Deployment (Render + MongoDB Atlas)

1. Create a free MongoDB Atlas cluster and copy its connection string.
2. **Backend:** New Web Service → root directory `backend`, build `npm install`, start `npm start`. Set env vars `MONGO_URI` (Atlas string) and `PORT` (Render provides one).
3. **Frontend:** New Static Site → root directory `frontend`, build `npm run build`, publish `dist`. Set `VITE_API_URL` to your backend URL.
4. Open the frontend URL — the full app works end-to-end.

## License

MIT — see [LICENSE](LICENSE).
