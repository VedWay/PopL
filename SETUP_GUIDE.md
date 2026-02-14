# 🚀 Complete Setup & Deployment Guide

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Quick Start](#quick-start)
3. [Detailed Setup](#detailed-setup)
4. [Testing the Application](#testing)
5. [Production Deployment](#production-deployment)
6. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Software
- **Node.js** v16 or higher ([Download](https://nodejs.org/))
- **MongoDB** (Local or Atlas)
  - Local: [Download MongoDB Community](https://www.mongodb.com/try/download/community)
  - Cloud: [MongoDB Atlas Free Tier](https://www.mongodb.com/cloud/atlas/register)
- **npm** or **yarn** (comes with Node.js)

### Check Installation
```bash
node --version  # Should be v16+
npm --version
mongod --version  # If using local MongoDB
```

## Quick Start

### 1. Clone/Extract Project
```bash
cd micro-community-builder
```

### 2. Backend Setup

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your settings
# On Mac/Linux:
nano .env
# On Windows:
notepad .env
```

**Minimum .env configuration:**
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/micro-community
JWT_SECRET=change_this_to_a_long_random_string_at_least_32_chars
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

**If using MongoDB Atlas:**
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/micro-community
```

```bash
# Start backend server
npm run dev

# You should see:
# ╔════════════════════════════════════════════════════════╗
# ║  Micro-Community Builder Server                        ║
# ║  Running on port 5000                                  ║
# ╚════════════════════════════════════════════════════════╝
```

### 3. Frontend Setup (New Terminal Window)

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit if needed (defaults should work)
nano .env  # or notepad .env
```

**Default .env:**
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

```bash
# Start frontend development server
npm run dev

# You should see:
# VITE v5.0.8  ready in 500 ms
# ➜  Local:   http://localhost:5173/
```

### 4. Access the Application

Open your browser and go to:
```
http://localhost:5173
```

## Detailed Setup

### MongoDB Setup

#### Option A: Local MongoDB

1. **Install MongoDB Community Server**
   - Download from https://www.mongodb.com/try/download/community
   - Follow installation wizard

2. **Start MongoDB**
   ```bash
   # Mac (with Homebrew)
   brew services start mongodb-community

   # Linux
   sudo systemctl start mongod

   # Windows
   # MongoDB runs as a service automatically after installation
   ```

3. **Verify MongoDB is running**
   ```bash
   mongosh
   # Should connect to mongodb://localhost:27017
   ```

#### Option B: MongoDB Atlas (Cloud)

1. **Create Account**: Go to https://www.mongodb.com/cloud/atlas/register
2. **Create Cluster**: Follow the free tier setup
3. **Get Connection String**:
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database user password
4. **Update .env**:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/micro-community?retryWrites=true&w=majority
   ```

### Environment Variables Explained

#### Backend .env

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/micro-community` |
| `JWT_SECRET` | Secret key for JWT tokens (IMPORTANT: Change in production) | `your_secret_key_min_32_chars` |
| `NODE_ENV` | Environment mode | `development` or `production` |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |

#### Frontend .env

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Socket.IO server URL | `http://localhost:5000` |

## Testing the Application

### 1. Register First User

1. Go to http://localhost:5173
2. Click "Don't have an account? Register"
3. Fill in:
   - Name: `John Doe`
   - Email: `john@test.com`
   - Password: `password123`
4. Click "Register"

### 2. Create an Intent

1. In the text area, type:
   ```
   Looking for React developers for weekend hackathon
   ```
2. Click "Find Matches"
3. You'll see the intent created with extracted tags like: `#react`, `#developers`, `#hackathon`

### 3. Register Second User (New Incognito Window)

1. Open new incognito/private window
2. Go to http://localhost:5173
3. Register with:
   - Name: `Jane Smith`
   - Email: `jane@test.com`
   - Password: `password123`

### 4. Create Matching Intent

1. As Jane, create intent:
   ```
   Need frontend developers for hackathon this weekend
   ```
2. Within seconds, both users should get matched!
3. You'll see a notification: "Match found!"

### 5. Test Chat

1. Click on the new group
2. Send messages from both users
3. Test typing indicators
4. Watch the expiry countdown

### 6. Test Admin Dashboard

1. **Make First User Admin**:
   ```bash
   # In a new terminal, connect to MongoDB
   mongosh

   # Use the database
   use micro-community

   # Update user role
   db.users.updateOne(
     { email: "john@test.com" },
     { $set: { role: "admin" } }
   )
   ```

2. **Access Admin Panel**:
   - Login as john@test.com
   - Go to http://localhost:5173/admin
   - View statistics, analytics, and charts

## Production Deployment

### Backend Deployment (Example: Heroku/Railway)

1. **Prepare for Production**:
   ```bash
   cd backend
   # Ensure package.json has:
   "scripts": {
     "start": "node server.js"
   }
   ```

2. **Set Environment Variables** on your hosting platform:
   ```
   PORT=5000
   MONGODB_URI=<your_atlas_uri>
   JWT_SECRET=<strong_random_string>
   NODE_ENV=production
   FRONTEND_URL=https://your-frontend-domain.com
   ```

3. **Deploy**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   
   # For Heroku
   heroku create your-app-name
   git push heroku main
   
   # For Railway
   # Connect via GitHub and deploy
   ```

### Frontend Deployment (Example: Vercel/Netlify)

1. **Build the Frontend**:
   ```bash
   cd frontend
   npm run build
   ```

2. **Set Environment Variables** on hosting platform:
   ```
   VITE_API_URL=https://your-backend-domain.com
   VITE_SOCKET_URL=https://your-backend-domain.com
   ```

3. **Deploy**:
   ```bash
   # For Vercel
   vercel --prod
   
   # For Netlify
   netlify deploy --prod
   ```

## Troubleshooting

### Backend won't start

**Error: "MongoDB connection failed"**
```bash
# Check if MongoDB is running
mongosh

# If not, start it:
# Mac
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows - check Services
```

**Error: "Port 5000 already in use"**
```bash
# Find process using port 5000
# Mac/Linux
lsof -i :5000

# Windows
netstat -ano | findstr :5000

# Kill the process or change PORT in .env
```

**Error: "JWT_SECRET not defined"**
```bash
# Make sure .env file exists in backend folder
cd backend
ls -la .env

# If not, create it:
cp .env.example .env
nano .env
```

### Frontend won't start

**Error: "Cannot connect to backend"**
1. Check backend is running on http://localhost:5000/health
2. Verify VITE_API_URL in frontend/.env
3. Check browser console for CORS errors

**Error: "Socket.IO connection failed"**
1. Check VITE_SOCKET_URL in .env
2. Verify backend Socket.IO is active
3. Check browser console for connection errors

### Common Issues

**"No matches found" even with similar intents:**
- Intents must be created within 5 minutes of each other
- Users must be online
- Tags must have at least 60% similarity
- Try using more specific keywords

**Groups expire too quickly:**
- Default expiry is 30 minutes
- Modify in `backend/models/Group.js`:
  ```javascript
  expiryDuration: {
    type: Number,
    default: 60, // Change to 60 minutes
  }
  ```

**"Not authorized" errors:**
- Check if JWT token is valid
- Try logging out and logging back in
- Clear browser localStorage: `localStorage.clear()`

### Database Issues

**Reset Database:**
```bash
mongosh
use micro-community
db.dropDatabase()
# Restart backend server
```

**View Data:**
```bash
mongosh
use micro-community
db.users.find().pretty()
db.groups.find().pretty()
db.intents.find().pretty()
```

## Support

### Check Logs

**Backend Logs:**
```bash
# Should show in terminal where backend is running
# Look for errors marked with "Error:"
```

**Frontend Logs:**
```bash
# Open browser console (F12)
# Check Console tab for errors
# Check Network tab for failed requests
```

### Health Checks

**Backend Health:**
```bash
curl http://localhost:5000/health
# Should return: {"status":"ok","timestamp":"...","uptime":...}
```

**Database Connection:**
```bash
# Check backend logs for:
# "MongoDB Connected: ..."
```

### Test Credentials

For testing, you can use:
- **User 1**: john@test.com / password123
- **User 2**: jane@test.com / password123
- **Admin**: Make any user admin via MongoDB

## Next Steps

1. ✅ Create multiple test users
2. ✅ Test intent matching with various keywords
3. ✅ Test group chat functionality
4. ✅ Test group expiry lifecycle
5. ✅ Explore trending page
6. ✅ Check admin analytics
7. ✅ Test on mobile devices
8. ✅ Deploy to production

## Performance Tips

1. **Index Optimization**: MongoDB indexes are already configured
2. **Rate Limiting**: Adjust in `backend/middleware/rateLimiter.js`
3. **Cleanup Schedule**: Modify cron timings in `backend/services/cleanupService.js`
4. **Socket.IO Scaling**: Use Redis adapter for multiple servers

## Security Checklist

- [ ] Change JWT_SECRET in production
- [ ] Use strong MongoDB password
- [ ] Enable MongoDB authentication
- [ ] Use HTTPS in production
- [ ] Set secure CORS origins
- [ ] Enable rate limiting
- [ ] Review and adjust permissions

## Useful Commands

```bash
# Check all running processes
npm run dev  # In both backend and frontend

# Kill process on port
# Mac/Linux
lsof -ti:5000 | xargs kill -9

# Windows
FOR /F "tokens=5" %P IN ('netstat -ano ^| findstr :5000') DO TaskKill /PID %P /F

# Database backup
mongodump --db micro-community --out ./backup

# Database restore
mongorestore --db micro-community ./backup/micro-community
```

---

**Need Help?** Check the main README.md or create an issue on GitHub!
