# MFB Digital Lending frontend

React application for staff and customer lending workflows. It talks to the Spring Boot API in `loan-backend-service`.

## Local development

1. Start the API on port 8080.
2. From this directory, install and run:

```bash
npm install
npm run dev
```

The dev server is http://localhost:3000 and proxies `/api` to http://localhost:8080, which matches the API's default CORS origin.

Leave `VITE_API_BASE_URL` empty for that proxy. Set it only when the API is on another host.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
