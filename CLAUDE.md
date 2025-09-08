# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React TypeScript frontend application for Compass, a travel planning assistant. The application uses Create React App as the build tool and includes features for authentication, trip planning, and chat-based interactions.

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (runs on http://localhost:3000)
npm start

# Build for production
npm run build

# Run tests
npm test

# Run a single test file
npm test -- LoginPage.test.tsx --watchAll=false

# Run tests in watch mode
npm test -- --watch
```

## Architecture Overview

### Tech Stack
- **Framework**: React 18 with TypeScript
- **Routing**: React Router v6
- **HTTP Client**: Axios with interceptors for authentication
- **Build Tool**: Create React App (react-scripts)
- **Testing**: Jest + React Testing Library

### API Configuration
- Backend API runs on `http://localhost:8080` (configured via proxy in package.json)
- Environment variable `REACT_APP_API_URL` can override the default API URL
- JWT-based authentication with access/refresh token management

### Core Architecture Patterns

#### Authentication Flow
- `AuthService` manages JWT tokens with automatic refresh mechanism
- Axios interceptors handle token attachment and refresh on 401 responses
- Tokens stored in localStorage with automatic loading on app initialization
- `ProtectedRoute` component wraps authenticated pages

#### Service Layer Pattern
All API interactions are abstracted through service classes in `/src/services/`:
- `authService.ts`: Authentication operations (login, signup, token management)
- `chatService.ts`: Chat interactions and message handling
- `tripService.ts`: Trip planning and management

Each service:
- Extends base Axios configuration with authentication headers
- Handles error responses and token refresh automatically
- Returns typed responses using TypeScript interfaces

#### Routing Strategy
- Public routes: `/login`, `/signup`
- Protected routes: `/` (main), `/dashboard`
- All protected routes wrapped with `ProtectedRoute` component that checks authentication state
- Automatic redirect to login for unauthenticated users

### Key Implementation Details

#### Token Management
The application implements a dual-token authentication system:
- Access tokens attached to all API requests via Axios interceptor
- Automatic token refresh on 401 responses
- Tokens persist across browser sessions via localStorage

#### Component Structure
- **Pages** (`/src/pages/`): Full-page components for routing
- **Components** (`/src/components/`): Reusable UI components
  - `ChatInterface`: Complex chat UI with message handling
  - `ProtectedRoute`: Authentication wrapper component
- **Services** (`/src/services/`): API interaction layer
- **Types** (`/src/types/`): TypeScript type definitions

#### CSS Organization
- Component-specific CSS files co-located with components
- Global styles in `index.css` and `App.css`
- No CSS framework currently in use - pure CSS

## Critical Files to Understand

1. **`src/services/authService.ts`**: Core authentication logic including token management and Axios interceptor setup
2. **`src/App.tsx`**: Main routing configuration and application structure
3. **`src/components/ProtectedRoute.tsx`**: Authentication guard implementation
4. **`src/types/auth.types.ts`**: TypeScript interfaces for authentication flow

## Development Notes

- The backend API must be running on port 8080 for development
- Environment variables should be prefixed with `REACT_APP_`
- TypeScript strict mode is enabled - ensure proper type safety
- The proxy configuration in package.json handles CORS during development