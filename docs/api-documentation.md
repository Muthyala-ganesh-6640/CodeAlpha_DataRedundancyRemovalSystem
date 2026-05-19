# DataGuard API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require the `Authorization: Bearer <token>` header.

---

## Authentication

### POST /auth/register
Register a new user.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": "...", "name": "John Doe", "email": "john@example.com", "role": "user" }
}
```

---

### POST /auth/login
Login and receive JWT token.

**Request Body:**
```json
{ "email": "john@example.com", "password": "securepassword" }
```

---

### GET /auth/me *(Protected)*
Get current user profile.

---

## Data Upload

### POST /upload *(Protected)*
Upload data for deduplication. Supports three modes:

**Mode 1 — JSON records:**
```json
{
  "records": [
    { "name": "Alice", "email": "alice@example.com" },
    { "name": "Bob", "email": "bob@example.com" }
  ]
}
```

**Mode 2 — Plain text:**
```json
{ "text": "Line one\nLine two\nLine three" }
```

**Mode 3 — File upload:**
Send as `multipart/form-data` with field `file` (CSV, JSON, or TXT).

**Response:**
```json
{
  "success": true,
  "batchId": "uuid-v4",
  "summary": {
    "total": 5,
    "unique": 3,
    "duplicate": 1,
    "false_positive": 1,
    "invalid": 0
  },
  "records": [...]
}
```

---

### POST /validate *(Protected)*
Validate records without storing them.

**Request Body:**
```json
{ "records": [{ "name": "Test", "email": "test@example.com" }] }
```

---

## Records

### GET /records *(Protected)*
Get paginated records with optional filters.

**Query Parameters:**
| Param     | Type   | Description                              |
|-----------|--------|------------------------------------------|
| status    | string | Filter: unique, duplicate, false_positive |
| search    | string | Search in name, email, text fields       |
| page      | number | Page number (default: 1)                 |
| limit     | number | Records per page (default: 20, max: 100) |
| source    | string | Filter: manual, csv, json, text          |
| sortBy    | string | Field to sort by (default: createdAt)    |
| sortOrder | string | asc or desc (default: desc)              |

---

### GET /records/:id *(Protected)*
Get a single record by ID.

---

### DELETE /records/:id *(Protected)*
Soft-delete a single record.

---

### DELETE /duplicates *(Protected)*
Remove all duplicate records for the current user.

**Response:**
```json
{ "success": true, "message": "42 duplicate records removed.", "deletedCount": 42 }
```

---

### GET /records/export *(Protected)*
Export records as CSV file.

**Query Parameters:**
- `status` (optional): Filter by status before export

---

## Analytics

### GET /analytics *(Protected)*
Get dashboard analytics.

**Response:**
```json
{
  "success": true,
  "analytics": {
    "summary": {
      "total": 150,
      "unique": 100,
      "duplicate": 40,
      "false_positive": 10,
      "redundancyRate": 33.3
    },
    "bySource": { "csv": 80, "json": 50, "manual": 20 },
    "chartData": [
      { "date": "2024-01-01", "unique": 10, "duplicate": 3, "false_positive": 1 }
    ],
    "recentActivity": [...]
  }
}
```

---

## Audit Logs

### GET /audit-logs *(Protected)*
Get paginated audit logs.

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 20)

---

## Error Responses

All errors follow this format:
```json
{
  "success": false,
  "message": "Error description"
}
```

| Status | Meaning                    |
|--------|----------------------------|
| 400    | Bad request / validation   |
| 401    | Unauthorized               |
| 403    | Forbidden                  |
| 404    | Not found                  |
| 409    | Conflict (duplicate email) |
| 429    | Rate limit exceeded        |
| 500    | Internal server error      |
