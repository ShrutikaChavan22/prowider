# Prowider – Lead Distribution System

A lead distribution platform built using Next.js, React, PostgreSQL, and Prisma. It manages customer service requests and distributes leads among service providers using predefined allocation rules, fair rotation, and monthly quotas.

## Features

- Customer service request submission.
- Automatic lead allocation to eligible providers.
- Fair provider rotation.
- Monthly provider quota management.
- Pending lead handling when allocation is not possible.
- Dashboard for monitoring providers and leads.
- Lead search and filtering.
- Email notifications to allocated providers.
- Failed notification tracking and manual retry.
- Subscription and payment webhook simulation.
- Duplicate payment event protection.
- Protected testing tools.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack application |
| React 19 | User interface |
| JavaScript | Application logic |
| PostgreSQL | Database |
| Prisma 6 | Database ORM |
| Nodemailer | Email notifications |
| Tailwind CSS 4 | Styling |

## Project Structure

```text
prowider/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
├── public/
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── dashboard/
│   │   ├── request-service/
│   │   ├── test-tools/
│   │   ├── page.js
│   │   ├── layout.js
│   │   └── globals.css
│   └── lib/
│       ├── email.js
│       ├── lead-distribution.js
│       ├── prisma.js
│       └── test-tools-auth.js
├── .env
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/ShrutikaChavan22/prowider.git
cd prowider
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the root directory.

Configure these variables with your own credentials:

```env
DATABASE_URL="YOUR_POSTGRESQL_DATABASE_URL"
WEBHOOK_SECRET="YOUR_WEBHOOK_SECRET"
TEST_TOOLS_PASSWORD="YOUR_TEST_TOOLS_PASSWORD"
TEST_TOOLS_SESSION_SECRET="YOUR_SESSION_SECRET"

SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="YOUR_EMAIL"
SMTP_PASSWORD="YOUR_GMAIL_APP_PASSWORD"
SMTP_FROM="YOUR_EMAIL"
```

Never commit your `.env` file or expose passwords and secret keys.

### 4. Apply database migrations

```bash
npx prisma migrate deploy
```

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Seed the database

```bash
node prisma/seed.js
```

The seed script creates 3 services and 8 providers with their service mappings.

### 7. Start the application

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Application Pages

| Route | Description |
|---|---|
| `/` | Main application |
| `/request-service` | Customer service request form |
| `/dashboard` | Lead and provider dashboard |
| `/test-tools` | Protected testing tools |

## Lead Distribution

The application distributes leads among three eligible providers according to service-specific allocation rules.

It supports:
- Mandatory provider allocation.
- Rotating provider selection.
- Monthly allocation quotas.
- Active/inactive provider checks.
- Pending leads when allocation requirements cannot be fulfilled.

## Email Notifications

Email notifications are created for allocated providers.

Failed notifications are recorded with error details and retry information. They can be processed again through the Test Tools page.

## Payment Simulation

The system includes a simulated subscription and payment workflow with signed webhook verification, duplicate event protection, and provider quota reset after successful payment processing.

This is a simulation and does not represent a live payment gateway integration.

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production application |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx prisma studio` | Open Prisma Studio |
| `npx prisma generate` | Generate Prisma Client |

## Future Enhancements

- Automatic scheduled notification retries.
- Real payment gateway integration.
- Production deployment.
- Advanced analytics and reporting.

## Repository

GitHub: https://github.com/ShrutikaChavan22/prowider

**Project:** Prowider – Lead Distribution System