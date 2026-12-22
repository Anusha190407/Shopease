# Nestro Project Instructions

## Project Overview
Nestro is a full-stack e-commerce application built using React, TypeScript, Node.js, Express and MongoDB.

## General Rules
- Understand the existing project structure before making changes.
- Follow the existing coding style and architecture.
- Do not rebuild or redesign the application unless explicitly requested.
- Avoid unnecessary features and dependencies.
- Explain proposed changes before implementing them.

## Security Rules
- Never expose database credentials, API keys or passwords.
- Never commit `.env` files.
- Keep sensitive configuration in environment variables.
- Validate user input on the backend.
- Never trust prices or order totals supplied by the frontend.

## Frontend Rules
- Use the existing React and TypeScript structure.
- Preserve the current Nestro design unless a design change is requested.
- Ensure buttons and forms perform their intended actions.
- Handle API loading states and errors appropriately.

## Backend Rules
- Use the existing Express API structure.
- Validate incoming requests.
- Calculate order totals using trusted database prices.
- Handle errors without exposing internal technical details.
- Preserve existing API contracts unless a change is approved.

## Database Rules
- Inspect existing Mongoose models before modifying schemas.
- Avoid destructive database operations.
- Never delete existing product or order data without explicit approval.

## Testing Rules
- Run relevant tests after making changes.
- Add tests for new functionality and bug fixes.
- Report test failures honestly.
- Do not claim tests passed unless they were actually executed.

## Approval Rules
- Ask for approval before major architectural changes.
- Ask before deleting files or changing database schemas.
- Do not automatically deploy or push changes to GitHub without permission.