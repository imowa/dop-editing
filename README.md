# Photo Studio App - CasaOS Deployment Guide

This app has been specifically modernized and optimized for a seamless, drag-and-drop deployment on **CasaOS** using the "Custom Install" (Docker Compose) feature.

## Prerequisites

1. A device running CasaOS.
2. The project repository available on your CasaOS device (either cloned via terminal or downloaded into a folder).

## Installation Steps (CasaOS)

Follow these steps exactly to install the app via the CasaOS Web UI:

1. **Open your CasaOS Dashboard.**
2. Go to **App Center** -> Click the **Custom Install** icon (top right).
3. Click on the **Import** button (top right).
4. Select the **Docker Compose** tab.
5. Copy and paste the contents of the `docker-compose.yml` file from this project. Note: you must edit the `backend` and `frontend` `build` paths to point to the absolute path where you cloned this repository on your CasaOS machine, or you must run `docker-compose up -d` directly from the terminal if you don't want to change paths.

Alternatively, if you are comfortable in your CasaOS terminal:
1. SSH into your CasaOS device.
2. `cd` into the directory where you cloned this repository.
3. Open `docker-compose.yml` and explicitly set your CasaOS IP address for the `CORS_ORIGIN` variable under `backend`.
4. Run:
   ```bash
   docker-compose up -d --build
   ```

## Configuration (Environment Variables)

The `docker-compose.yml` explicitly defines the following backend environment variables. You should customize them before importing:

- `DATA_PATH=/data` (Do not change this, it aligns with the volume bind mount).
- `SESSION_SECRET=replace-with-a-long-random-string` (Change this to any random secure string).
- `ADMIN_USERNAME=admin` (Change if desired).
- `ADMIN_PASSWORD=admin123` (Change to secure your admin account).
- `CORS_ORIGIN=http://YOUR_CASAOS_IP:8080` (**CRITICAL:** Replace `YOUR_CASAOS_IP` with the actual local IP address of your CasaOS device).

## Accessing the App

Once CasaOS finishes building and starts the containers:

- **Frontend (What customers and you see):** `http://<YOUR_CASAOS_IP>:8080`
- **Backend API:** `http://<YOUR_CASAOS_IP>:3000`

### First Login

1. Go to `http://<YOUR_CASAOS_IP>:8080/admin/login`
2. **Username:** `admin` (or what you set in `ADMIN_USERNAME`)
3. **Password:** `admin123` (or what you set in `ADMIN_PASSWORD`)

## Data Storage

All your photos, templates, and the internal SQLite database are safely mapped to a standard CasaOS AppData folder:
`/DATA/AppData/dop-editing/data`

You can easily browse, backup, or modify these files directly through the CasaOS "Files" app.

## Updating

If you used the terminal method for deployment, pull the latest code and rebuild:

```bash
git pull
docker-compose up -d --build
```
