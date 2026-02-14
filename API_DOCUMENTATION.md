# API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## Authentication Endpoints

### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "skills": ["React", "Node.js"],
  "bio": "Full-stack developer"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "name": "John Doe",
    "email": "john@example.com",
    "skills": ["React", "Node.js"],
    "role": "user"
  }
}
```

### Login
```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "name": "John Doe",
    "email": "john@example.com",
    "isOnline": true
  }
}
```

### Get Current User
```http
GET /auth/me
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "user": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "name": "John Doe",
    "email": "john@example.com",
    "skills": ["React", "Node.js"],
    "isOnline": true,
    "preferences": {
      "notifications": true,
      "locationSharing": false
    }
  }
}
```

### Update Profile
```http
PUT /auth/update
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "John Smith",
  "bio": "Senior developer",
  "skills": ["React", "Node.js", "MongoDB"],
  "preferences": {
    "notifications": true
  }
}
```

### Logout
```http
POST /auth/logout
Authorization: Bearer <token>
```

---

## Intent Endpoints

### Create Intent
```http
POST /intents
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "rawIntent": "Looking for React developers for weekend hackathon",
  "expiryMinutes": 60
}
```

**Response:**
```json
{
  "success": true,
  "intent": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "rawIntent": "Looking for React developers for weekend hackathon",
    "extractedTags": ["react", "developers", "hackathon", "weekend"],
    "category": "development",
    "urgency": "medium",
    "desiredGroupSize": 5,
    "status": "active",
    "expiresAt": "2024-02-14T15:00:00.000Z"
  },
  "message": "Intent created! Looking for matches..."
}
```

### Get Active Intents
```http
GET /intents/active
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "count": 2,
  "intents": [
    {
      "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
      "rawIntent": "Need frontend devs",
      "extractedTags": ["frontend", "devs"],
      "status": "active",
      "matchedGroupId": null
    }
  ]
}
```

### Get Intent History
```http
GET /intents/history?limit=20
Authorization: Bearer <token>
```

### Get Trending Tags
```http
GET /intents/trending?hours=24
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "trending": [
    { "tag": "react", "count": 45 },
    { "tag": "gaming", "count": 38 },
    { "tag": "study", "count": 32 }
  ]
}
```

### Cancel Intent
```http
DELETE /intents/:id
Authorization: Bearer <token>
```

### Get Tag Suggestions
```http
GET /intents/suggestions?input=dev
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "suggestions": ["developer", "development", "devops", "device"]
}
```

---

## Group Endpoints

### Get User's Groups
```http
GET /groups?status=active
Authorization: Bearer <token>
```

**Query Parameters:**
- `status`: Filter by status (active, expired, archived)

**Response:**
```json
{
  "success": true,
  "count": 3,
  "groups": [
    {
      "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
      "name": "React Dev Team",
      "tags": ["react", "development"],
      "activeMemberCount": 4,
      "status": "active",
      "expiresAt": "2024-02-14T15:00:00.000Z",
      "timeRemaining": 1800000,
      "creator": {
        "_id": "...",
        "name": "John Doe"
      }
    }
  ]
}
```

### Get Group Details
```http
GET /groups/:id
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "group": {
    "_id": "65f1a2b3c4d5e6f7g8h9i0j1",
    "name": "React Dev Team",
    "description": "Auto-matched group for React development",
    "tags": ["react", "development"],
    "members": [
      {
        "userId": {
          "_id": "...",
          "name": "John Doe",
          "isOnline": true
        },
        "role": "creator",
        "joinedAt": "2024-02-14T14:00:00.000Z",
        "isActive": true
      }
    ],
    "status": "active",
    "expiryDuration": 30,
    "expiresAt": "2024-02-14T15:00:00.000Z",
    "messageCount": 24,
    "unreadCount": 3,
    "isMember": true
  }
}
```

### Get Group Messages
```http
GET /groups/:id/messages?limit=100&before=2024-02-14T14:00:00.000Z
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "count": 50,
  "messages": [
    {
      "_id": "...",
      "groupId": "...",
      "senderId": {
        "_id": "...",
        "name": "John Doe",
        "avatar": ""
      },
      "content": "Hello everyone!",
      "type": "text",
      "reactions": [],
      "createdAt": "2024-02-14T14:05:00.000Z"
    }
  ]
}
```

### Join Public Group
```http
POST /groups/:id/join
Authorization: Bearer <token>
```

### Leave Group
```http
POST /groups/:id/leave
Authorization: Bearer <token>
```

### Report Group
```http
POST /groups/:id/report
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "reason": "Inappropriate content"
}
```

### Get Trending Groups
```http
GET /groups/discover/trending?hours=24
Authorization: Bearer <token>
```

### Get Recommended Groups
```http
GET /groups/discover/recommended?limit=5
Authorization: Bearer <token>
```

---

## Admin Endpoints

All admin endpoints require admin role.

### Get Platform Statistics
```http
GET /admin/stats
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "stats": {
    "users": {
      "total": 1523,
      "online": 234,
      "newToday": 45,
      "newThisWeek": 189
    },
    "groups": {
      "active": 67,
      "expired": 234,
      "archived": 1203,
      "createdToday": 23,
      "createdThisWeek": 156
    },
    "intents": {
      "active": 34,
      "matched": 189,
      "expired": 456,
      "createdToday": 78
    },
    "messages": {
      "total": 45678,
      "today": 1234,
      "thisWeek": 8901
    }
  }
}
```

### Get Analytics
```http
GET /admin/analytics?days=7
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "analytics": {
    "trendingTags": [
      { "tag": "react", "count": 45 }
    ],
    "peakTimes": [
      { "_id": { "hour": 14 }, "count": 234 }
    ],
    "categoryDistribution": [
      { "_id": "development", "count": 123 }
    ],
    "groupMetrics": {
      "avgMemberCount": 4.5,
      "avgMessageCount": 18.2,
      "avgSessionDuration": 45.6
    }
  }
}
```

### Get All Groups
```http
GET /admin/groups?status=active&limit=50&page=1
Authorization: Bearer <token>
```

### Delete Group
```http
DELETE /admin/groups/:id
Authorization: Bearer <token>
```

### Get All Users
```http
GET /admin/users?search=john&limit=50&page=1
Authorization: Bearer <token>
```

### Trigger Manual Cleanup
```http
POST /admin/cleanup
Authorization: Bearer <token>
```

---

## Socket.IO Events

### Connection

**Client → Server:**
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'your_jwt_token' }
});
```

### Events Reference

#### Client → Server

**join_room**
```javascript
socket.emit('join_room', { groupId: 'group_id' });
```

**leave_room**
```javascript
socket.emit('leave_room', { groupId: 'group_id' });
```

**send_message**
```javascript
socket.emit('send_message', {
  groupId: 'group_id',
  content: 'Hello!',
  type: 'text'
});
```

**typing**
```javascript
socket.emit('typing', {
  groupId: 'group_id',
  isTyping: true
});
```

**react_message**
```javascript
socket.emit('react_message', {
  messageId: 'message_id',
  emoji: '👍'
});
```

**mark_read**
```javascript
socket.emit('mark_read', {
  groupId: 'group_id',
  messageId: 'message_id'
});
```

#### Server → Client

**match_found**
```javascript
socket.on('match_found', (data) => {
  // data = { group, message, matchCount }
});
```

**new_message**
```javascript
socket.on('new_message', (message) => {
  // message = { _id, groupId, senderId, content, ... }
});
```

**user_joined**
```javascript
socket.on('user_joined', (data) => {
  // data = { groupId, user }
});
```

**user_left**
```javascript
socket.on('user_left', (data) => {
  // data = { groupId, userId, userName }
});
```

**user_typing**
```javascript
socket.on('user_typing', (data) => {
  // data = { userId, userName, groupId, isTyping }
});
```

**group_expiring**
```javascript
socket.on('group_expiring', (data) => {
  // data = { groupId, groupName, timeRemaining, message }
});
```

**group_expired**
```javascript
socket.on('group_expired', (data) => {
  // data = { groupId, groupName, message }
});
```

**error**
```javascript
socket.on('error', (error) => {
  // error = { message }
});
```

---

## Error Responses

All endpoints may return error responses in this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

### Common HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing or invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

### Rate Limits

- **General API**: 100 requests per 15 minutes per IP
- **Authentication**: 5 attempts per 15 minutes per IP
- **Intent Creation**: 10 intents per 5 minutes
- **Messages**: 30 messages per minute

---

## Example Usage

### Complete Flow Example

```javascript
// 1. Register
const registerResponse = await fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'John Doe',
    email: 'john@test.com',
    password: 'password123'
  })
});
const { token } = await registerResponse.json();

// 2. Create Intent
const intentResponse = await fetch('http://localhost:5000/api/intents', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    rawIntent: 'Looking for React developers'
  })
});

// 3. Connect Socket
const socket = io('http://localhost:5000', {
  auth: { token }
});

// 4. Listen for matches
socket.on('match_found', (data) => {
  console.log('Matched!', data.group);
  
  // Join the group room
  socket.emit('join_room', { groupId: data.group._id });
});

// 5. Send message
socket.emit('send_message', {
  groupId: 'group_id',
  content: 'Hello team!'
});

// 6. Listen for messages
socket.on('new_message', (message) => {
  console.log('New message:', message);
});
```

---

## Postman Collection

Import this JSON to Postman for easy testing:

```json
{
  "info": {
    "name": "Micro-Community API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "auth": {
    "type": "bearer",
    "bearer": [
      {
        "key": "token",
        "value": "{{token}}",
        "type": "string"
      }
    ]
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:5000/api"
    },
    {
      "key": "token",
      "value": ""
    }
  ]
}
```
