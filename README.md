# Photo Studio App - Deployment Guide

This guide explains how to deploy the Photo Studio App on a NAS or server using Docker.

## Prerequisites

- Docker
- Docker Compose

## Setup Steps

1. **Clone the repository** to your NAS/Server.
2. **Configure Environment:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set a secure `SESSION_SECRET`.
   ```bash
   nano .env
   ```
3. **Run with Docker Compose:**
   ```bash
   docker-compose up -d --build
   ```

## Accessing the App

- **Frontend (Customer & Admin):** `http://YOUR_NAS_IP:8080`
- **Backend API:** `http://YOUR_NAS_IP:3000`

### Important Config
In `docker-compose.yml`, update `VITE_API_URL` under the `frontend` service to match your NAS IP if needed (though the build uses relative paths, this env var is kept for reference or if proxying is advanced).

## First Login

1. Go to `http://YOUR_NAS_IP:8080/admin/login`
2. **Username:** `admin`
3. **Password:** `admin123` (or as configured in `.env`)

## Updating

To update the application code:

```bash
git pull
docker-compose up -d --build
```
