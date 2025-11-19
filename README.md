# ClassTap Web - Attendance Management System

A modern, beautiful web application built with Next.js for managing attendance.

## Features

- 🎨 Beautiful, modern UI with gradient designs
- 🔐 Secure authentication system
- 📱 Responsive design
- ⚡ Fast and optimized with Next.js

## Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn

### Installation

1. Navigate to the web-app directory:
```bash
cd web-app
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file (optional):
```env
NEXT_PUBLIC_API_URL=https://isys556-attendance-production.up.railway.app
```

### Running the Application

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Login Credentials

For testing, use:
- **Username:** `ljin`
- **Password:** `tcljin556`

## Project Structure

```
web-app/
├── app/
│   ├── dashboard/     # Dashboard page (protected)
│   ├── layout.tsx     # Root layout
│   └── page.tsx       # Login page
├── components/
│   └── LoginPage.tsx  # Login component
└── public/            # Static assets
```

## Build for Production

```bash
npm run build
npm start
```

## Technologies Used

- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **React 19** - UI library
