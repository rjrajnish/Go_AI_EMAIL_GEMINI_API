# Go AI Email Gemini API

A full-stack email generation workspace built around a Go backend, MongoDB template storage, and a React frontend. The project is designed for teams that want to create reusable email templates, manage them centrally, and generate polished email drafts with Gemini from a clean local developer workflow.

## Overview

This project provides a focused template-to-generation pipeline:

- create and store reusable email templates
- update and delete templates from the UI
- generate complete email drafts from saved templates using Gemini
- manage everything from a responsive React frontend backed by Go APIs

## Tech Stack

- Backend: Go, Gorilla Mux, MongoDB
- AI integration: Gemini API
- Frontend: React, Vite, Axios
- Local runner: Node-based root dev script for starting frontend and backend together

## Project Structure

```text
.
|- go_ai_email_generation/   # Go API, MongoDB store, Gemini integration
|- go_ai_frontend/           # React frontend for template management and email generation
|- scripts/dev.js            # Root runner for local development
```

## Features

- Template CRUD support
  Create, update, list, and delete reusable email templates.

- Gemini-powered generation
  Merge template variables and generate complete email drafts through the Go service.

- Developer-friendly local workflow
  Start both apps from the repository root with one command.

- Responsive frontend
  A modern UI for managing templates and reviewing generated output across desktop and mobile sizes.

## Environment Variables

Create `go_ai_email_generation/.env` using `go_ai_email_generation/.env.example`.

Required backend settings:

```env
PORT=8081
MONGO_URI=mongodb://localhost:27017
MONGO_DB=emailgen
GEMINI_MODEL=models/gemini-2.5-flash
GEMINI_API_KEY=your_gemini_api_key
```

## Running Locally

From the project root:

```powershell
npm.cmd run dev
```

This starts:

- `go_ai_email_generation` with `go run .`
- `go_ai_frontend` with `npm run dev`

If `go_ai_frontend/node_modules` does not exist, the root runner installs frontend dependencies automatically before starting Vite.

Press `Ctrl+C` to stop both services.

## Frontend

The frontend is available in:

```text
go_ai_frontend/
```

It supports:

- browsing saved templates
- editing existing templates
- deleting templates
- selecting a template for generation
- copying generated email output

## Backend API

The Go backend exposes template and generation endpoints under:

```text
/api/v1
```

Main routes:

- `GET /api/v1/templates`
- `GET /api/v1/templates/{id}`
- `POST /api/v1/templates`
- `PUT /api/v1/templates/{id}`
- `DELETE /api/v1/templates/{id}`
- `POST /api/v1/generate`

## Development Notes

- MongoDB must be running locally and reachable through `MONGO_URI`.
- The backend loads configuration from `.env`.
- The frontend defaults to the Go API at `http://localhost:8081` unless overridden by environment variables.

## Purpose

This repository is a practical starter for AI-assisted email generation workflows. It combines structured template management with LLM-backed drafting so developers can build and test personalized email systems using a straightforward Go + React architecture.
