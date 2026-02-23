# DOP Editing - Project Workflow & Database Architecture

This document is formatted for Claude AI (or any LLM) to quickly ingest the context, workflow logic, and database architecture of the DOP Editing / Casa OS Photo Studio project.

## 1. System Overview
The application is a standalone Photo Studio/Booth event management system. It relies on an **Express.js** backend utilizing a local **SQLite** database (`better-sqlite3`). It manages photography sessions (called "Registers"), automated photo uploads & processing (scaling/thumbnails), and applying overlay frames (Templates) to user photos.

## 2. Database Schema & Architecture
The database is fully relational within SQLite, utilizing synchronous execution. Key tables include:

1. **`admin_users`**: Used for dashboard authentication via `express-session` and `bcrypt`.
2. **`registers`**: Represents a customer session or invoice.
   - Core fields: `register_number` (unique identifier, e.g., a queue or order ID), `customer_name`, `session_date`, `is_active` (for soft deletes).
3. **`photos`**: Individual photos taken during a register's session.
   - Core fields: `register_id` (Foreign Key), `filename` (display image), `thumb_filename`, `original_filename`.
4. **`templates`**: Overlay frames used to compose final images.
   - Core fields: `name`, `bg_color`, `is_active`.
5. **`template_versions`**: Supports versioning of overlay PNGs without breaking previous sessions. 
   - Core fields: `template_id`, `version_number`, `filename`, `is_current`.
6. **`template_slots`**: Defines the physical coordinates on the template where user photos will be inserted.
   - Core fields: `version_id`, `slot_index`, `shape_type`, `x`, `y`, `width`, `height`, `radius`.

## 3. "Registration" Workflow (Customer Sessions)
*Note: In this application, "registration" does NOT mean a user signing up for an account. It refers to creating a "Register" (a session/ticket for a customer).*

### The Flow:
1. **Creation (`POST /api/registers`)**: An admin or automated POS system creates a new register by submitting a `register_number`, `customer_name`, and `session_date`.
2. **Validation (`POST /api/registers/validate`)**: Before a guest can use the photo booth or access their session, the application strictly validates their `register_number`. If valid and `is_active = 1`, it grants the system a `customerId` / `register.id`.
3. **Soft Deletion (`DELETE /api/registers/:id`)**: Registers are never hard-deleted to preserve accounting/metrics. They are updated to `is_active = 0`.

## 4. File Filing & Storage Workflow
The system employs a strict physical and relational filing structure for image assets. Photos and templates are handled differently.

### A. Photo Upload Workflow
- **Endpoint**: `POST /api/photos/upload/:registerId`
- **Logic**:
  1. Accepts an array of files via `multer`.
  2. Validates that the requested `registerId` exists in the database.
  3. Passes files to a Sharp/Jimp-based `processPhoto` utility.
  4. Generates **three tiers of files**:
     - `thumbs/`: Low-resolution WebP/JPGs for quick UI rendering (cached for 7 days).
     - `originals/`: The unedited input directly from the DSLR/Webcam (cached for 1 year, immutable).
     - `/`: The standard display version (cached for 30 days).
  5. The generated filenames are stored in the `photos` table linked to the `register_id`.
- **Deletion**: Hard deletes row from DB and removes all three physical files from the disk via `processDeletePhoto`.

### B. Template Upload Workflow
- **Endpoint**: `POST /api/templates` & `POST /api/templates/:id/versions`
- **Logic**:
  1. Templates are uploaded as transparent `.png` files.
  2. The image goes through `processTemplate` which likely optimizes it and scales it.
  3. The system inserts the metadata into `templates` but assigns the actual file to `template_versions` as `version 1` (marked as `is_current = 1`).
  4. Admins can upload new versions of the same template (`addVersion`). The new image creates a new row in `template_versions` and becomes the active version, archiving the old layout.
  5. The specific image cutouts (coordinates) are saved independently via `POST /api/templates/:versionId/slots`.

## 5. Key Constraints & Takeaways for AI Analysis
- **Synchronous Database**: `better-sqlite3` is synchronous. Notice that backend queries do not use `.then()` or `await` (e.g., `stmt.get()`, `stmt.run()`).
- **File System Ties**: Database rows natively tie to the filesystem. When generating UI components or modifying image processing, you must ensure you are accounting for the Three-Tier photo layout (`original`, `thumb`, `display`).
- **Data Protection**: Entities like Templates and Registers use *soft deletes* (`is_active = 0`), while Photos use *hard deletes* (purged from disk to save space).
- **Express Static Routing**: Assets are served directly via Express middleware with aggressive browser caching headers based on immutability (e.g., originals never change, thumbs might).
