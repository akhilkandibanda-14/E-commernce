# Giftingwellness — Corporate Gifting Platform

The website and admin portal for **Giftingwellness**, a corporate gifting business. Customers browse gifts, ask for quotes and send order enquiries. The team manages products, page content and enquiries from a separate admin portal.

- **Frontend:** React 18 + Vite
- **Backend:** Node.js + Express REST API
- **Storage:** MongoDB when `MONGODB_URI` is set, otherwise JSON files in `backend/src/data/`

## Contents

1. [Features](#features)
2. [Getting started](#getting-started)
3. [Demo accounts](#demo-accounts)
4. [Pages](#pages)
5. [Managing products](#managing-products)
6. [API](#api)
7. [Project structure](#project-structure)
8. [Tests and checks](#tests-and-checks)
9. [Deployment](#deployment)

## Features

### Store
- Catalogue with categories and subcategories, search, filters, sorting and paging
- Categories such as Gift Sets, Bottles, Mugs, Pens, Diaries, Bags, Mobile Stands and Electrical Gadgets
- Product pages with specifications and a bulk quote form
- Bag, saved items and order enquiries. There is no online payment: the team replies with a quote
- Catalogue requests and bulk enquiries
- Sign-in by email, or with Google when Clerk is configured

### Admin portal
- Add, edit and delete products, and upload images
- Import products in bulk, with import history and rollback
- Edit the home page, menus, categories, brands, services and contact details
- Manage orders, quotes, enquiries and catalogue requests
- See registered users and visitor counts

## Getting started

You need [Node.js](https://nodejs.org/) 20.19 or newer, and npm.

**1. Install the packages** from the project root:

```bash
npm --prefix backend install
npm --prefix frontend install
```

**2. Create `backend/.env`** by copying `backend/.env.example`, then edit it:

| Setting | Needed? | Purpose |
| :--- | :--- | :--- |
| `JWT_SECRET` | **Yes** | Signs login sessions. Use a random string of at least 32 characters |
| `ADMIN_PASSWORD` | On a live site | Password for `admin@giftingwellness.com`, at least 12 characters |
| `MONGODB_URI` | On live sites | MongoDB connection string. Leave empty on your computer to use the JSON files. See [Storage](#storage) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | No | Sends order and enquiry emails. Leave empty to turn email off |
| `EMAIL_FROM`, `ADMIN_ALERT_EMAIL`, `SUPPORT_PHONE` | No | Sender, alert address and phone number used in emails |
| `CLERK_SECRET_KEY` | No | Google sign-in. The frontend also needs `VITE_CLERK_PUBLISHABLE_KEY` |

Replace or empty every placeholder value you don't use. To create a `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit `.env` files.

**3. Start everything** from the project root:

```bash
npm run dev
```

| Service | Address |
| :--- | :--- |
| Store | http://localhost:5173 |
| Admin portal | http://localhost:5174 |
| Store API | http://localhost:5000 |
| Admin API | http://localhost:5001 |

To start them separately, use `npm run dev:backend` and `npm run dev:frontend`.

## Demo accounts

For local development:

| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator | `admin@giftingwellness.com` | `admin123` |
| Customer | `user@giftingwellness.com` | `user123` |

The one-click demo sign-in buttons appear only in local development.

> **On a live site** `admin123` never works. Set `ADMIN_PASSWORD` in the hosting provider's settings; until you do, admin email sign-in is off. The customer demo account does not exist there. Keep real customer data out of a public repository.

## Pages

### Store

| Route | Page |
| :--- | :--- |
| `/` | Home |
| `/products`, `/products/:category` | Catalogue |
| `/products/:category/:id` | Product |
| `/cart` | Bag and order enquiry |
| `/orders` | Order history |
| `/about` | About us |
| `/login` | Sign in |
| `/terms`, `/privacy`, `/refund-policy`, `/shipping-policy` | Policies |

### Admin (administrators only)

| Route | Page |
| :--- | :--- |
| `/admin` | Product list |
| `/admin/add-product`, `/admin/edit-product/:id` | Add or edit a product |
| `/admin/import` | Bulk import |
| `/admin/orders` | Orders |
| `/admin/quotes` | Quotes and enquiries |
| `/admin/catalogue-requests` | Catalogue requests |
| `/admin/users` | Users and visitors |
| `/admin/site-content` | Page content, menus and categories |

## Managing products

- **Add one:** open **Add Product** in the admin portal, fill in the form, check the preview and publish.
- **Add many:** use **Import** with a CSV or JSON file. An import can be rolled back.
- **Set a price later:** the products from the Jay Ambe Gifts catalogue (SKUs `JA-001` to `JA-263`) are priced at 0 and show "Contact us for pricing". Search `JA-` in the admin product list to set real prices. The PUMA (`PUMA-…`), Reebok (`RBK-…`), Adidas (`ADI-…`), Swiss Military (`SM-…`), Jack & Jones (`JJ-…`), Vero Moda (`VM-…`), United Colors of Benetton (`UCB-…`), Marks & Spencer (`MS-…`), Sheaffer (`SHF-…`), Cross (`CRS-…`), Waterman (`WTM-…`), power bank diary (`PBD-…`), boAt (`BOAT-…`), Scott (`SCT-…`), American Tourister (`AMT-…`), Levi's (`LEVI-…`), U.S. Polo Assn. (`USP-…`), Monte Carlo (`MC-…`), Hummel (`HML-…`), Rare Rabbit (`RR-…`), Caslay (`CAS-…`), Xelect (`XLT-…`), Selected Homme (`SLH-…`), Skechers (`SKC-…`) and Arrow (`ARW-…`) catalogue products work the same way.
- **Products shipped with an update:** products added to `catalog.json` reach a live database only when they are listed in `backend/src/data/catalogueAdditions.js`. They are copied once, so later price changes and removals are kept.
- **No brand entered:** the product is saved with the brand "Giftingwellness".

Changes are saved to MongoDB when `MONGODB_URI` is set, otherwise to `backend/src/data/catalog.json`.

## API

Protected routes need an `Authorization: Bearer <token>` header. In local development, products, page content and images can be changed only through the admin API on port 5001.

### Accounts

| Method | Endpoint | Access |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public |
| `POST` | `/api/auth/register` | Public |
| `GET` | `/api/auth/me` | Signed in |

### Products

| Method | Endpoint | Access |
| :--- | :--- | :--- |
| `GET` | `/api/products` (up to 100 per page) | Public |
| `GET` | `/api/products/:id` | Public |
| `GET` | `/api/products/featured/new-arrivals`, `/featured/best-sellers` | Public |
| `GET` | `/api/products/meta/categories`, `/meta/styles` | Public |
| `POST` | `/api/products` | Admin |
| `PUT`, `DELETE` | `/api/products/:id` | Admin |
| `POST` | `/api/products/bulk-import`, `/bulk-import/rollback` | Admin |
| `GET` | `/api/products/bulk-import/history` | Admin |
| `POST` | `/api/upload` | Admin |

### Orders and enquiries

| Method | Endpoint | Access |
| :--- | :--- | :--- |
| `POST` | `/api/orders` | Signed in |
| `POST` | `/api/orders/enquiry` | Public |
| `GET` | `/api/orders`, `/api/orders/:orderId` | Signed in |
| `PATCH` | `/api/orders/:orderId/status` | Admin |
| `POST` | `/api/quote`, `/api/enquiries`, `/api/catalogue-requests` | Public |
| `POST` | `/api/coupons/validate` | Public |

### Site

| Method | Endpoint | Access |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Public |
| `GET` | `/api/site-content` | Public |
| `PUT` | `/api/site-content` | Admin |
| `GET` | `/api/admin/analytics`, `/api/admin/users` | Admin |

## Project structure

```
├── backend/
│   ├── src/
│   │   ├── server.js        # Store and admin servers
│   │   ├── routes/          # API routes
│   │   ├── middleware/      # Sign-in, validation and rate limits
│   │   ├── services/        # Emails
│   │   └── data/            # Catalogue, users, orders and page content
│   ├── test/                # Backend tests
│   └── uploads/             # Images uploaded from the admin portal
├── frontend/
│   ├── public/              # Logo, icons and product photos
│   ├── src/
│   │   ├── components/      # Store and admin pages
│   │   ├── context/         # Sign-in, page content and saved items
│   │   ├── utils/           # Shared helpers
│   │   └── styles/
│   └── e2e/                 # Browser tests
├── import_staging/          # Prepared catalogue import files
├── scripts/dev-all.js       # Starts everything for development
├── render.yaml              # Render setup
└── vercel.json              # Vercel setup
```

## Tests and checks

| Check | Command (from the project root) |
| :--- | :--- |
| Backend tests | `npm test` |
| Lint | `npm --prefix frontend run lint` |
| Production build | `npm --prefix frontend run build` |
| Browser tests | `npm --prefix frontend run test:e2e` |

The tests write to `backend/src/data/`. Run them on a copy of the project, or discard those data changes afterwards.

## Storage

Without `MONGODB_URI`, the app reads and writes the JSON files in `backend/src/data/`. That suits local development.

Live sites need MongoDB. Hosts such as Vercel have a read-only disk, so without it admin changes fail to save and new orders are lost.

- The first start on an empty database copies the products and page content into it, and creates the admin account. Orders, customer accounts, enquiries and quotes start empty. After that the database is the only source: editing or deploying the JSON files no longer changes the live site.
- Products, orders, users, enquiries, quotes, page content, uploaded images and visitor counts are stored in collections that start with `gw_`.
- The demo customer login works only in local development.
- The built-in admin password always comes from `ADMIN_PASSWORD` and is never stored in the database.
- If the database can't be reached, visitors can still browse products. Anything that would save data returns an error instead of a false confirmation.
- `/api/health` shows `storage` and whether `mongodb` is `connected`.

To run the database tests, point them at a MongoDB server you can write to: `TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm test`. They use a temporary database and delete it afterwards.

## Deployment

In production the backend serves the built frontend and the API together on one port. `render.yaml` holds the Render setup and `vercel.json` the Vercel setup.

Set `JWT_SECRET`, `ADMIN_PASSWORD`, `MONGODB_URI` and any email or Clerk keys in the hosting provider's settings, not in the repository.
