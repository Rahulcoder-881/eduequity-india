# EduEquity India

### Every child’s right to learn is India’s path to progress.

An interactive education-equity dashboard that makes barriers to learning in India easier to explore. EduEquity India brings education indicators, demographic context, state-level insights, and action-oriented resources together in one place.

## Dashboard preview

![EduEquity India dashboard showing education demographics and dropout-rate comparisons](screenshots/education-dashboard-overview.jpg)

## What you can explore

- **Education indicators:** Review enrollment and dropout trends, with source references shown alongside the data.
- **Demographic context:** Explore how barriers affect communities differently, including Scheduled Castes and Tribes, girls, children with disabilities, and rural learners.
- **State-level insights:** Compare education indicators across India using the state map and statistics.
- **Research and responses:** Browse barriers, interventions, case studies, funding mechanisms, and policy recommendations.
- **Ways to take action:** Search colleges and exams, and find ways to get involved.

## About the project

Educational disadvantage is shaped by more than access to a school. Geography, household resources, gender, disability, and historical exclusion all affect whether children can enroll, attend, and continue learning. This project brings those factors into a single, accessible experience so students, educators, researchers, and community organizations can move from data to informed action.

The dashboard presents its sources next to relevant visualizations—for example, the overview references UDISE+ 2024–25 and NFHS-5—so readers can trace the context behind the indicators.

## Technology

- React, TypeScript, and Vite
- Express 5 API service
- PNPM workspace

## Run and build

This repository is a PNPM workspace with separate web and API services.

### 1. Install dependencies
```bash
pnpm install
```

### 2. Build
```bash
pnpm run build
```

### 3. Development
Run the API and web services:

**API Server:**
```bash
PORT=8080 pnpm --filter @workspace/api-server run dev
```

**Web Frontend:**
```bash
PORT=3000 pnpm --filter @workspace/edu-india run dev
```

Vite proxies `/api` requests to `http://localhost:8080` during development, allowing seamless local development without external proxies or platform dependencies.
