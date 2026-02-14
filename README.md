# Real-Time Context-Based Micro-Community Builder

A full-stack web application that creates temporary, intent-based micro-communities with real-time matching, chat, and analytics.

## 🚀 Features

- **AI-Powered Intent Matching**: NLP-based tag extraction and smart user matching
- **Real-Time Communication**: WebSocket-powered chat, notifications, and updates
- **Temporary Communities**: Auto-expiring groups with lifecycle management
- **Analytics Dashboard**: Trending topics, heatmaps, and usage metrics
- **Smart Recommendations**: AI-driven group suggestions
- **Privacy & Security**: JWT auth, rate limiting, auto-deletion

## 📁 Project Structure

```
micro-community-builder/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── rateLimiter.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Intent.js
│   │   ├── Group.js
│   │   └── Message.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── intents.js
│   │   ├── groups.js
│   │   └── admin.js
│   ├── services/
│   │   ├── nlpService.js
│   │   ├── matchingEngine.js
│   │   └── cleanupService.js
│   ├── sockets/
│   │   └── socketHandler.js
│   ├── utils/
│   │   └── helpers.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── context/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## 🛠️ Tech Stack

### Backend
- Node.js + Express.js
- MongoDB + Mongoose
- Socket.IO
- JWT Authentication
- Node-cron for cleanup

### Frontend
- React.js + Vite
- Tailwind CSS
- Socket.IO Client
- Chart.js
- React Router

## ⚙️ Setup Instructions

### Prerequisites
- Node.js v16+
- MongoDB running locally or Atlas URI
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/micro-community
JWT_SECRET=your_super_secret_jwt_key_change_in_production
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

4. Start the server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

4. Start development server:
```bash
npm run dev
```

5. Open browser at `http://localhost:5173`

## 🎯 Usage Flow

1. **Register/Login**: Create account or login
2. **Create Intent**: Enter natural language intent (e.g., "Looking for React developers for weekend project")
3. **Get Matched**: Algorithm finds similar users in real-time
4. **Join Community**: Auto-join matched micro-community
5. **Collaborate**: Chat, share, and work together
6. **Auto-Expire**: Community expires after set duration

## 🧠 Matching Algorithm

The matching engine uses:
- **Tag Similarity**: Extracted keywords comparison
- **Time Window**: Active users in last 5 minutes
- **Availability**: Online status
- **Threshold**: >60% tag overlap triggers match
- **Group Size**: Minimum 2 users required

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input sanitization
- Auto-deletion of expired data
- CORS configuration

## 📊 Admin Dashboard

Access at `/admin` (admin role required):
- Active/expired communities
- Trending intents
- Peak usage heatmap
- Community health metrics
- User management

## 🌟 Key Features Explained

### Intent Extraction
```javascript
Input: "Need 2 frontend devs for hackathon"
Output: {
  tags: ["frontend", "devs", "hackathon", "2"],
  urgency: "high",
  groupSize: 2
}
```

### Expiry Management
- Configurable duration (15/30/60/custom minutes)
- Countdown timer in UI
- Warning notification at 5 minutes
- Auto-archive on expiry
- Cron job cleanup every hour

### Real-Time Notifications
- Match found
- User joined/left
- New message
- Group expiring
- Trending topics

## 🚀 Production Deployment

### Environment Variables
Set these in production:
- `MONGODB_URI`: Production MongoDB URI
- `JWT_SECRET`: Strong secret key
- `NODE_ENV=production`
- `FRONTEND_URL`: Production frontend URL

### Build Frontend
```bash
cd frontend
npm run build
```

### Start Backend
```bash
cd backend
npm start
```

## 📈 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Intents
- `POST /api/intents` - Create intent
- `GET /api/intents/active` - Get active intents
- `GET /api/intents/trending` - Get trending intents

### Groups
- `GET /api/groups` - Get user's groups
- `GET /api/groups/:id` - Get group details
- `POST /api/groups/:id/leave` - Leave group
- `POST /api/groups/:id/report` - Report group

### Admin
- `GET /api/admin/stats` - Get platform stats
- `GET /api/admin/groups` - Get all groups
- `GET /api/admin/analytics` - Get analytics data

## 🔌 Socket Events

### Client → Server
- `join_room` - Join group chat
- `send_message` - Send message
- `typing` - Typing indicator
- `leave_room` - Leave room

### Server → Client
- `match_found` - New match notification
- `user_joined` - User joined group
- `user_left` - User left group
- `new_message` - New message received
- `group_expiring` - Expiry warning
- `group_expired` - Group expired

## 📝 License

MIT License

## 🤝 Contributing

Pull requests welcome! Please follow the existing code structure.

## 📧 Support

For issues, please create a GitHub issue or contact support.
