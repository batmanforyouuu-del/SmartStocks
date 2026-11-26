# SmartStock — Restaurant Inventory & Predictive Procurement

A responsive, static website prototype based on the research paper **“A Dynamic Restaurant Inventory and Predictive Procurement Platform.”**

## Features in this prototype
- Dashboard with sample inventory KPIs, stock overview and alerts
- Ingredient search, category filtering, add ingredient and stock adjustment
- Illustrative seven-day demand forecast
- Purchase-order approval interactions
- Supplier comparison cards
- Food-waste logging
- FIFO / FEFO guidance
- Responsive layout for desktop and mobile

## Run locally
1. Download and extract this project.
2. Open `index.html` in a modern browser.
3. No build step or package installation is required.

For best results, use a local static server (for example VS Code Live Server).

## Publish with GitHub Pages
1. Create a new GitHub repository (for example `smartstock-restaurant-inventory`).
2. Upload `index.html`, `styles.css`, `script.js`, and this README to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`, then Save.
6. Wait for GitHub Pages to publish the site. Your public URL will be shown in the Pages section.

## Important prototype limitations
- All records and actions are demonstration data held in browser memory. Refreshing the page resets changes.
- There is no login, database, backend API, live supplier connection, POS integration, barcode scanner, or real purchase-order transmission.
- Forecast figures and chart bars are illustrative, not produced by a trained ML model.
- The sample date, supplier names, ratings, costs and stock quantities are for demonstration only.

## Suggested production architecture
- Frontend: React or a progressively enhanced static client
- Backend API: Python (FastAPI) or Node.js
- Database: PostgreSQL
- Forecasting: moving average baseline first; evaluate ARIMA or LSTM when sufficient historical data exists
- Integrations: POS/billing, supplier catalogue and notifications
- Security: role-based access, encrypted transport, backups and audit logs

## Project basis
The prototype reflects the research paper's core concepts: real-time stock visibility, low-stock and expiry alerts, demand forecasting, reorder recommendations, supplier comparison, waste tracking, FIFO/FEFO, and sustainability monitoring.
