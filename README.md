# CVScreen AI

### AI-Powered CV Screening & Internship Intake System

![Next.js](https://img.shields.io/badge/Next.js-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-20232A?logo=react)
![JavaScript](https://img.shields.io/badge/JavaScript-black?logo=javascript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-white?logo=tailwindcss)
![Node.js](https://img.shields.io/badge/Node.js-white?logo=nodedotjs)
![Sopa database](https://img.shields.io/badge/Sopa database-black?logo=Sopa database)
![Google Gemini](https://img.shields.io/badge/Google-Gemini-blue)

## Overview

CVScreen AI is a full-stack recruitment platform designed
to simplify internship applications, CV processing and
candidate evaluation through AI-assisted screening.

The system was developed as a Software Engineering semester
project at the Institute of Space Technology, Islamabad,
for a real-world recruitment use case.

## Key Features

### Applicant Portal

- User registration and authentication
- Internship browsing
- Multi-step application form
- PDF and DOCX resume uploading
- Application status tracking
- Personal dashboard and profile management

### HR Administration Portal

- Executive recruitment dashboard
- Candidate directory
- Detailed candidate profiles
- AI-assisted screening results
- Custom position-specific evaluation criteria
- Candidate shortlisting
- Interview coordination
- Recruitment analytics and reports
- Bulk candidate intake

### AI Screening Engine

- Automated CV text extraction
- Rule-based weighted candidate scoring
- Google Gemini integration
- Candidate summaries, strengths and gaps
- Deterministic fallback when Gemini is unavailable
- Human review of screening results

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React.js, JavaScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Next.js API Routes |
| Database | Firebase Cloud Firestore |
| Local Data Support | JSON file persistence |
| AI Integration | Google Gemini API |
| PDF Processing | pdf-parse |
| DOCX Processing | Mammoth.js |
| Authentication | JWT, bcryptjs, JOSE |
| Validation | Zod |
| Email | Nodemailer |
| Charts | Chart.js |
| Icons | Lucide React |

## System Architecture

```mermaid
flowchart TD
    A[Applicants] --> C[Next.js Frontend]
    B[HR Administrators] --> C
    C --> D[Backend API Routes]
    D --> E[Authentication and Validation]
    D --> F[CV Processing]
    F --> G[Rule-Based Screening]
    G --> H[Google Gemini API]
    D --> I[Firebase Cloud Firestore]
    G --> I
    H --> I
    D --> J[Email Notifications]
```

## Project Structure

```text
cvscreen-ai/
├── app/           # Frontend pages and API routes
├── components/    # Reusable UI components
├── lib/
│   ├── ai/         # AI integration and fallback scoring
│   ├── auth/       # Authentication and sessions
│   ├── repositories/ # Database operations
│   ├── security/   # Security utilities
│   ├── services/   # Business logic
│   └── validation/ # Validation schemas
├── public/        # Public assets
├── scripts/       # Setup and database utilities
├── tests/         # Automated tests
├── docs/          # Documentation, when included
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20.9+ (or the version required by package.json)
- npm
- Firebase project for cloud database mode
- Gemini API key for AI enrichment (optional)

### Installation

```bash
git clone https://github.com/ijazahmad1008/cvscreen-ai.git
cd cvscreen-ai
npm ci
```

### Environment Configuration

Copy `.env.example` to `.env.local`.

Configure your own authorized Firebase credentials,
JWT secret, Gemini API key and SMTP settings as needed.

Never commit private credentials or production applicant data.

### Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

## Testing

```bash
npm test
```

The project includes automated tests for authentication,
API routes, security, repositories and CV screening.

## Development Methodology

Modified Waterfall Model:

1. Requirements Analysis
2. Feasibility Study
3. System Design
4. Implementation
5. Testing
6. Deployment and Handover

## Development Team

| Member | Role |
|---|---|
| Ijaz Ahmad | Primary Developer |
| Muhammad Abuzar Raja | Team Member |
| Muhammad Yahya Jajua | Team Member |
| Usman Azeem | Team Member |
| Aliha Ashfaq | Team Member |
| Mahpara Niaz | Team Member |
| Adina Javed | Team Member |

## Security and Privacy

- Password hashing
- JWT-based authentication
- HTTP-only session cookies
- Role-based access checks
- Input validation and sanitization
- File validation and rate limiting
- Server-side environment configuration

AI screening is advisory only. Final recruitment decisions
remain under human HR control.

Gemini integration processes applicant CV information.
Enable it only with appropriate privacy authorization.

## Acknowledgements

Developed at the Institute of Space Technology, Islamabad,
for the Software Engineering course.

## Project Status

Academic client-based software project.

