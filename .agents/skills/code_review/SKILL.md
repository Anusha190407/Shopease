---
name: 'code-review'
description: Reviews frontend and backend application code for correctness, bugs, security, performance, maintainability and test coverage. Use when evaluating existing software code.
---

# Code Review Skill

## Purpose
Provide a systematic and evidence-based review of application code.

## Review Procedure

### 1. Understand the project
- Identify the frontend and backend technologies.
- Inspect the project structure.
- Understand the purpose of important modules and API endpoints.

### 2. Check correctness
- Look for incorrect conditions and calculations.
- Identify logical errors.
- Check whether functions handle unexpected inputs.

### 3. Check backend
- Inspect API routes.
- Check request validation.
- Check database operations.
- Verify error handling.

### 4. Check frontend
- Inspect component behaviour.
- Check form validation.
- Look for incorrect state updates.
- Check API integration.

### 5. Check security
- Look for exposed credentials.
- Check unsafe input handling.
- Inspect sensitive information handling.

### 6. Check tests
- Identify existing tests.
- Check whether important scenarios are covered.
- Suggest missing test cases.

## Reporting Rules
- Use evidence for every confirmed finding.
- Mention the relevant file and line number.
- Classify issues as Critical, High, Medium or Low.
- Explain the impact and suggested fix.
- Separate confirmed bugs from possible improvements.
- Never invent findings.
- Never modify application files.

## Expected Output
1. Confirmed findings.
2. Possible improvements.
3. Test coverage and missing cases.
4. Overall assessment.