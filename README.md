# Data Redundancy Removal System

A scalable, cloud-based web application that validates incoming data, identifies redundant entries, prevents duplicate storage, and stores only unique verified data in MongoDB Atlas.

## 🚀 Features

- **User Authentication** — JWT-based auth with bcrypt password hashing
- **Data Upload** — Support for text records, CSV, and JSON files
- **Duplicate Detection** — SHA-256 hashing, Levenshtein distance, fuzzy matching
- **Redundancy Classification** — Unique / Redundant / False Positive labels
- **Admin Dashboard** — Analytics, charts, validation logs
- **Search & Filter** — Filter by record status
- **Export** — Download reports as CSV
- **Security** — Rate limiting, Helmet.js, input sanitization
- **Docker** — Containerized deployment
- **Cloud Ready** — MongoDB Atlas + Render/Railway deployment

## 📁 Folder Structure

```
data-redundancy-system/
├── client/          # React.js frontend
├── server/          # Node.js + Express backend
├── docker/          # Docker configuration
├── docs/            # API documentation
└── docker-compose.yml
```

## 🛠️ Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React.js, Tailwind CSS, Axios     |
| Backend    | Node.js, Express.js               |
| Database   | MongoDB Atlas                     |
| Auth       | JWT, bcrypt                       |
| DevOps     | Docker, Docker Compose            |
| Deployment | Render / Railway / AWS            |

## ⚙️ Setup Instructions

### Prerequisites
- Node.js >= 18
- MongoDB Atlas account
- Docker (optional)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/data-redundancy-system.git
cd data-redundancy-system
```

### 2. Backend Setup
```bash
cd server
cp .env.example .env
# Fill in your MongoDB URI and JWT secret in .env
npm install
npm run dev
```

### 3. Frontend Setup
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

### 4. Docker Setup (Full Stack)
```bash
# From project root
cp server/.env.example server/.env
# Edit server/.env with your values
docker-compose up --build
```

## 🔑 Environment Variables

### Server (`server/.env`)
```
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/redundancy_db
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

### Client (`client/.env`)
```
VITE_API_URL=http://localhost:5000/api
```

## 📡 API Endpoints

| Method | Endpoint            | Description                  | Auth |
|--------|---------------------|------------------------------|------|
| POST   | /api/auth/register  | Register new user            | No   |
| POST   | /api/auth/login     | Login user                   | No   |
| GET    | /api/auth/me        | Get current user             | Yes  |
| POST   | /api/upload         | Upload data records          | Yes  |
| POST   | /api/validate       | Validate records             | Yes  |
| GET    | /api/records        | Get all records              | Yes  |
| DELETE | /api/duplicates     | Remove duplicate records     | Yes  |
| GET    | /api/analytics      | Get dashboard analytics      | Yes  |
| GET    | /api/records/export | Export records as CSV        | Yes  |

## 🧪 Sample Test Data

See `docs/sample-data.json` for example payloads.

## 🐳 Docker Deployment

```bash
docker-compose up --build -d
```

Services:
- **client** → http://localhost:3000
- **server** → http://localhost:5000

## ☁️ Cloud Deployment (Render)

1. Push to GitHub
2. Create a new Web Service on [Render](https://render.com)
3. Set root directory to `server`
4. Add environment variables
5. Deploy

For frontend, create a Static Site pointing to `client` with build command `npm run build`.

## 📊 Dashboard Preview

- Total uploaded records
- Unique vs duplicate breakdown
- Validation logs
- Real-time charts (Recharts)
- Search & filter table

## 🔒 Security

- Helmet.js HTTP headers
- Express rate limiting (100 req/15min)
- MongoDB injection prevention (express-mongo-sanitize)
- XSS protection (xss-clean)
- Input validation (express-validator)

## 📄 License

MIT
