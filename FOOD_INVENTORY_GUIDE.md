# Smart Pantry & Food Inventory Guide

## Tracking Food Items (`/inventory` & `/calendar`)
- **Adding Items**: Save directly from Photo AI scans, Barcode/FSSAI lookups, or click **Add Item** inside Smart Pantry.
- **Date Types (`FoodDateType`)**:
  - **Best Before (`best_before`)**: Quality peak guidance; food may remain usable afterward if properly stored and undamaged.
  - **Expiry Date (`expiry`)**: Manufacturer shelf-life date.
  - **Use-By Date (`use_by`)**: Strict safety threshold for perishable items; discard after this date.
- **Storage Zones (`StorageZone`)**: Organize inventory across **Fridge**, **Crisper**, **Freezer**, **Pantry**, and **Counter**.
- **Calendar View (`/calendar`)**: Displays items chronologically grouped by date urgency (Overdue, Due Today, Due within 3 Days, Later).
- **Packaging Date Confirmation**: When Gemini Vision reads printed text on packaging, the Scanner requires reviewing and checking the confirmation box (`dateConfirmed`) before saving to prevent OCR misreads from creating false expiry confidence.
- **CSV Export & Offline Persistence**: Works offline via IndexedDB (`BioVeritasLocalDb` v2) + `localStorage`, and syncs to Firestore automatically once signed in with a verified account.
