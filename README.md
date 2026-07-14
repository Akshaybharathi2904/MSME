# ComplianceHub - MSME Digital Compliance Platform

A production-ready Digital Compliance and Regulatory Assistance Platform for MSMEs built with the MERN Stack.

## Tech Stack

- **Frontend**: React.js + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT + bcrypt
- **File Upload**: Multer + Cloudinary
- **AI Integration**: Gemini API (with static fallback)
- **Charts**: Recharts
- **PDF Generation**: jsPDF + jspdf-autotable

## Features

- JWT Authentication with Role-based Access (Owner, Accountant, Admin)
- Business Profile with auto-assigned compliance rules
- Compliance Dashboard with charts and statistics
- Full CRUD Compliance Management
- Document Upload & Management with Cloudinary
- AI Compliance Assistant (Gemini API / static fallback)
- Regulatory Updates Module
- PDF Report Generation
- Admin Panel (Users, Rules, Analytics, Broadcast)
- Light/Dark Mode
- Fully Responsive UI

## Prerequisites

- Node.js >= 18
- MongoDB (local or Atlas)
- Cloudinary account (for file uploads)
- Gemini API key (optional, has fallback)

## Installation

### 1. Clone and install dependencies

```bash
# Install all dependencies
npm run install:all
```

### 2. Configure environment variables

**Server** (`server/.env`):
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/msme_compliance
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 3. Seed the database

```bash
npm run seed
```

This creates:
- 15 compliance rules
- 5 regulatory updates
- Admin user: `admin@msme.com` / `Admin@123`

### 4. Run the application

```bash
# Run both frontend and backend
npm run dev

# Or run separately:
npm run server   # Backend on http://localhost:5000
npm run client   # Frontend on http://localhost:5173
```

## API Documentation

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |
| PUT | `/api/auth/change-password` | Change password |

### Business Profile
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/business` | Get profile |
| POST | `/api/business` | Create/update profile |

### Compliance
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/compliance` | List compliances |
| GET | `/api/compliance/stats` | Get statistics |
| POST | `/api/compliance` | Create compliance |
| PUT | `/api/compliance/:id` | Update compliance |
| DELETE | `/api/compliance/:id` | Delete compliance |

### Documents
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/documents` | List documents |
| GET | `/api/documents/expiring` | Expiring documents |
| POST | `/api/documents` | Upload document |
| PUT | `/api/documents/:id` | Update document |
| DELETE | `/api/documents/:id` | Delete document |

### AI Assistant
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/chat` | Chat with AI |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/:type` | Generate report data |

Types: `compliance_status`, `pending_compliance`, `expiring_documents`, `audit_summary`

### Admin (Admin role required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/analytics` | Platform analytics |
| GET | `/api/admin/users` | List users |
| PUT | `/api/admin/users/:id` | Update user |
| DELETE | `/api/admin/users/:id` | Delete user |
| GET | `/api/admin/compliance-rules` | List rules |
| POST | `/api/admin/compliance-rules` | Create rule |
| PUT | `/api/admin/compliance-rules/:id` | Update rule |
| DELETE | `/api/admin/compliance-rules/:id` | Delete rule |
| POST | `/api/admin/broadcast` | Broadcast notification |

## Deployment

### Frontend (Vercel)
1. Push `client/` to GitHub
2. Import to Vercel
3. Set `VITE_API_URL` environment variable to your backend URL
4. Deploy

### Backend (Render)
1. Push `server/` to GitHub
2. Create Web Service on Render
3. Set all environment variables
4. Start command: `node index.js`
5. Deploy

## Project Structure

```
msme-compliance-platform/
├── server/
│   ├── config/          # DB and Cloudinary config
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Auth, error, upload middleware
│   ├── models/          # Mongoose models
│   ├── routes/          # Express routes
│   ├── utils/           # Seed script
│   └── index.js         # Entry point
├── client/
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── context/     # Auth and Theme context
│       ├── layouts/     # Main layout with sidebar
│       ├── pages/       # All page components
│       ├── services/    # API service functions
│       └── types/       # TypeScript types
└── package.json         # Root scripts
```

## Default Credentials

- **Admin**: admin@msme.com / Admin@123
- Register new accounts via `/register`
