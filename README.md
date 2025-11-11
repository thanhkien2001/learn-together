# 🎓 Learn Together - Fullstack Chat & Video Calling App

![Demo App](/frontend/public/screenshot-for-readme.png)

A full-featured language exchange platform with real-time messaging, video calling, and group collaboration features.

## ✨ Highlights

- 🌐 **Real-time Messaging** with Typing Indicators & Reactions
- 📹 **1-on-1 and Group Video Calls** with Screen Sharing & Recording
- 🔐 **JWT Authentication** & Protected Routes
- 🌍 **Language Exchange Platform** with 32 Unique UI Themes
- ⚡ **Tech Stack**: React + Express + MongoDB + TailwindCSS + TanStack Query
- 🧠 **Global State Management** with Zustand
- 🚨 **Error Handling** (Frontend & Backend)
- 🚀 **Free Deployment Ready**
- 🎯 Built with Scalable Technologies like Stream
- ⏳ And much more!

## 🛠️ Tech Stack

### Frontend
- React 19
- Vite
- TanStack Query
- Zustand
- TailwindCSS + DaisyUI
- Stream Chat & Video SDK
- React Router
- Axios

### Backend
- Node.js
- Express.js
- MongoDB (Mongoose)
- Stream Chat API
- JWT Authentication
- Bcrypt

## 📋 Prerequisites

- Node.js 18+
- MongoDB 6.0+
- npm or yarn
- Stream.io account (for API keys)

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/thanhkien2001/learn-together.git
cd learn-together
```

### 2. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Setup

#### Backend (.env)

Create `backend/.env` file:

```env
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/learn-together
STREAM_API_KEY=your_stream_api_key_here
STREAM_API_SECRET=your_stream_api_secret_here
JWT_SECRET_KEY=your_jwt_secret_key_here
OPENROUTER_API_KEY=your_openrouter_api_key_here
FRONTEND_URL=http://localhost:5173
```

#### Frontend (.env)

Create `frontend/.env` file:

```env
VITE_STREAM_API_KEY=your_stream_api_key_here
```

**Get API Keys:**
- Stream API Keys: [GetStream.io](https://getstream.io/)
- Generate JWT Secret: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- OpenRouter API Key (optional): [OpenRouter.ai](https://openrouter.ai/)

### 4. Start MongoDB

```bash
# On Linux/WSL
sudo systemctl start mongod

# Or manually
mongod --dbpath ~/mongodb-data
```

### 5. Run the Application

#### Backend

```bash
cd backend
npm run dev
```

#### Frontend

```bash
cd frontend
npm run dev
```

### 6. Access the Application

Open your browser and navigate to:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5001

## 📚 Documentation

- [SETUP_WSL.md](./SETUP_WSL.md) - Detailed WSL setup guide
- [QUICK_START_WSL.md](./QUICK_START_WSL.md) - Quick start guide for WSL
- [DATABASE.md](./DATABASE.md) - Database structure documentation

## 🎯 Features

### Authentication
- User registration and login
- JWT-based authentication
- Protected routes
- User onboarding

### Real-time Chat
- One-on-one messaging
- Group chats
- Typing indicators
- Message reactions
- File sharing

### Video Calling
- 1-on-1 video calls
- Group video calls
- Screen sharing
- Call recording

### Groups
- Create and manage groups
- Invite members
- Group chat
- Task management
- Todo lists

### Language Exchange
- Connect with language learners
- Find language exchange partners
- Practice with native speakers
- Track learning progress

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is licensed under the ISC License.

## 👨‍💻 Author

**Thanh Kien**

- GitHub: [@thanhkien2001](https://github.com/thanhkien2001)

## 🙏 Acknowledgments

- [Stream.io](https://getstream.io/) for chat and video infrastructure
- [DaisyUI](https://daisyui.com/) for beautiful UI components
- [TanStack Query](https://tanstack.com/query) for data fetching
- All contributors and users of this project

---

⭐ If you like this project, please give it a star on GitHub!

