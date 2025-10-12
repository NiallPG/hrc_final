# Frontend Setup Guide

## Architecture

The frontend follows a clean, organized structure similar to the backend:

```
front_dia/
├── src/
│   ├── app/               # Expo Router screens
│   │   ├── _layout.js     # Root layout with AuthProvider
│   │   ├── index.js       # Initial route with auth redirect
│   │   ├── login.js       # Login route
│   │   ├── signup.js      # Signup route
│   │   └── home.js        # Protected home route
│   ├── assets/            # App assets
│   │   └── images/
│   │       ├── logo.png   # App logo
│   │       ├── icon.png   # App icon
│   │       └── ...        # Other images
│   ├── components/        # Reusable UI components
│   │   ├── Button.js
│   │   ├── Input.js
│   │   ├── Logo.js
│   │   └── index.js
│   ├── config/            # Configuration files
│   │   ├── api.js         # API endpoints and config
│   │   ├── theme.js       # Theme colors and styles
│   │   └── index.js
│   ├── context/           # React Context providers
│   │   ├── AuthContext.js # Authentication state management
│   │   └── index.js
│   ├── screens/           # Screen components
│   │   ├── LoginScreen.js
│   │   ├── SignupScreen.js
│   │   ├── HomeScreen.js
│   │   └── index.js
│   ├── services/          # API and storage services
│   │   ├── api.js         # Axios API client
│   │   ├── storage.js     # Secure token storage
│   │   └── index.js
│   └── utils/             # Utility functions
│       ├── validation.js
│       └── index.js
└── app.json               # Expo configuration
```

## Installation

1. Install dependencies:
```bash
cd front_dia
npm install
```

2. Configure API endpoint:
- Open `src/config/api.js`
- Update `BASE_URL` to your backend URL:
  - For development on physical device: Use your computer's IP address
  - For Android emulator: `http://10.0.2.2:4000`
  - For iOS simulator: `http://localhost:4000`

## Running the App

### Development
```bash
npm start
```

### Run on Android
```bash
npm run android
```

### Run on iOS
```bash
npm run ios
```

## Features

### Authentication
- ✅ JWT-based authentication
- ✅ Secure token storage using expo-secure-store
- ✅ Auto-login on app restart
- ✅ Protected routes
- ✅ Session management

### Screens
- **Login Screen**: Email and password authentication with validation
- **Signup Screen**: User registration with name, email, and password
- **Home Screen**: Protected screen for authenticated users

### Components
- **Button**: Customizable button with variants (primary, secondary, outline)
- **Input**: Text input with validation, labels, and secure text entry
- **Logo**: App logo component

### Theme
- Professional design with provided color scheme
- Consistent spacing and typography
- Responsive layouts
- Clean, modern UI

## API Integration

The app connects to the backend API endpoints:
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user (protected)

## Security

- JWT tokens stored securely using expo-secure-store
- Password fields with show/hide toggle
- Form validation on all inputs
- Automatic token refresh on app launch
- Protected routes with authentication checks

## Next Steps

1. Ensure backend is running on port 4000
2. Update API configuration with correct URL
3. Run the app and test login/signup
4. Build additional features on top of the authentication system

