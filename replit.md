# Content Management System

## Overview

This is a full-stack content management system (CMS) built with React and Express, designed for managing blog posts, pages, categories, media files, and users. The application features a modern admin interface with authentication, role-based access control, and comprehensive content management capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **UI Library**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite for development and bundling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: JWT tokens with bcrypt for password hashing
- **File Uploads**: Multer middleware for handling media uploads
- **Session Management**: Connect-pg-simple for PostgreSQL session storage

### Database Design
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Centralized schema definition in shared directory
- **Tables**: Users, categories, posts, pages, and media with proper relationships
- **Features**: UUID primary keys, timestamps, soft deletes, and hierarchical categories

### Authentication & Authorization
- **Strategy**: JWT-based authentication with refresh tokens
- **Role System**: Three-tier role system (admin, editor, user)
- **Password Security**: Bcrypt hashing with salt rounds
- **Protected Routes**: Frontend route protection with role-based access

### Content Management Features
- **Posts**: Full CRUD operations with categories, tags, and featured images
- **Pages**: Static page management with templates and hierarchical structure
- **Categories**: Hierarchical category system with colors and descriptions
- **Media**: File upload and management with metadata and organization
- **Users**: User management with profiles and role assignment

### API Architecture
- **Design**: RESTful API with consistent response formatting
- **Validation**: Input validation using Zod schemas
- **Error Handling**: Centralized error handling with custom error classes
- **Pagination**: Built-in pagination support for list endpoints
- **File Handling**: Dedicated endpoints for media upload and management

## External Dependencies

### Database
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **Drizzle Kit**: Database migrations and schema management

### UI Components
- **Radix UI**: Headless component library for accessibility
- **Lucide React**: Icon library for UI elements
- **Tailwind CSS**: Utility-first CSS framework

### Development Tools
- **Vite**: Development server and build tool with HMR
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Fast JavaScript bundler for production builds

### Authentication & Security
- **JWT**: JSON Web Tokens for stateless authentication
- **Bcrypt**: Password hashing library for security

### File Processing
- **Multer**: Middleware for handling multipart/form-data uploads
- **File System**: Node.js fs module for file operations

### State Management
- **TanStack Query**: Server state synchronization and caching
- **React Hook Form**: Form state management with validation