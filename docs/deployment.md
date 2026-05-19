# Deployment Guide

## Option 1: Docker Compose (Recommended)

```bash
# 1. Clone and configure
git clone https://github.com/your-username/data-redundancy-system.git
cd data-redundancy-system

# 2. Set up environment
cp server/.env.example server/.env
# Edit server/.env with your MongoDB Atlas URI and JWT secret

# 3. Build and run
docker-compose up --build -d

# 4. View logs
docker-compose logs -f

# 5. Stop
docker-compose down
```

Services will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

---

## Option 2: Render.com

### Backend
1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repository
3. Set:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add environment variables from `server/.env.example`

### Frontend
1. Create a new **Static Site** on Render
2. Connect the same repository
3. Set:
   - **Root Directory**: `client`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Add environment variable: `VITE_API_URL=https://your-backend.onrender.com/api`

---

## Option 3: Railway

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy backend
cd server
railway init
railway up

# Deploy frontend
cd ../client
railway init
railway up
```

---

## Option 4: AWS (EC2 + Docker)

```bash
# On EC2 instance
sudo apt update && sudo apt install -y docker.io docker-compose git

# Clone repo
git clone https://github.com/your-username/data-redundancy-system.git
cd data-redundancy-system

# Configure
cp server/.env.example server/.env
nano server/.env  # Add your values

# Run
docker-compose up -d --build
```

Configure security group to allow ports 3000 and 5000.

---

## MongoDB Atlas Setup

1. Create account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free M0 cluster
3. Create a database user
4. Whitelist your IP (or 0.0.0.0/0 for all)
5. Get connection string: `mongodb+srv://user:pass@cluster.mongodb.net/redundancy_db`
6. Add to `MONGODB_URI` in your `.env`
