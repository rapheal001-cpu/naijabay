# Naija-Bay API Endpoint Reference

Base: `/api/v1/`. Trailing slash enforced. Auth uses JWT cookies (`access`, `refresh`) via auth_kit. Unless marked public, endpoints require authentication.

- Schema: `/api/v1/schema/`
- Swagger: `/api/v1/docs/`
- ReDoc: `/api/v1/redoc/`

For request/response payload details, see [ENDPOINTS_PROCESS.md](./ENDPOINTS_PROCESS.md).

## Accounts / Auth (`/api/v1/accounts/auth/`)

Auth routes are provided by `auth_kit.urls` (login, logout, registration, verify-email, resend-email, password reset/change, user, token refresh/verify), plus NaijaBay routes:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| GET | `/notifications/` | user | List notifications |
| GET | `/user/<int:pk>/` | user | Other user profile |
| POST | `/create-store/` | user | Create store |
| GET | `/my-store/` | user | My store |
| GET | `/store-detail/<slug:slug>/` | public/user | Store detail |
| GET | `/followers/<int:pk>/` | public/user | Followers |
| GET | `/following/<int:pk>/` | public/user | Following |
| GET/POST | `/feedback/`, `/feedback/create/`, `/feedback/<id>/...` | varies | Seller feedback |
| GET/POST | `/saved-searches/` | user | Saved searches |
| POST | `/verification/submit/` | user | Verification request |
| GET | `/verification/me/` | user | My verification status |

## Products (`/api/v1/products/`)

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| GET | `/` | public | List/search products |
| GET | `/categories/` | public | Category list |
| POST | `/create/` | user | Create product |
| POST | `/create/images/` | user | Upload product images |
| POST | `/update/images/<product_id>/` | user | Replace product images |
| DELETE | `/image/delete/<image_id>/` | user | Delete image |
| GET | `/featured/` | public | Featured listings |
| GET | `/deals/flash/` | public | Flash deals |
| POST | `/rate/<product_slug>/` | user | Rate product |
| GET | `/my-listings/` | user | My listings |
| GET | `/favorites/` | user | Favorite products |
| GET | `/recently-viewed/` | user | Recently viewed |
| POST | `/report/<product_slug>/` | user | Report product |
| GET | `/moderation/queue/` | staff | Moderation queue |
| POST | `/moderation/<product_slug>/action/` | staff | Approve/reject listing |
| GET/PATCH/PUT/DELETE | `/detail/<product_slug>/` | public/owner | Product detail/edit/delete |
| GET/POST | `/<product_slug>/offers/` | user | Offers |
| POST | `/offers/<pk>/respond/` | user | Accept/decline offer |
| POST | `/<product_slug>/callbacks/` | user | Request callback |
| GET | `/<product_slug>/videos/` | public | Listing videos |
| POST | `/<product_slug>/videos/upload/` | owner | Upload video |

## Core (`/api/v1/core/`)

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| POST | `/mark-all-notifications-as-read/` | user | Mark all notifications read |
| POST | `/delete-all-notifications/` | user | Delete all notifications |
| POST | `/mark-notification-as-read/<id>/` | user | Mark notification read |
| DELETE | `/delete-notification/<id>/` | user | Delete notification |
| POST | `/toggle-favorite-product/<slug>/` | user | Toggle favorite |
| POST | `/toggle-follow-user/<user_id>/` | user | Toggle follow |
| GET | `/attributes/` | public | Attribute definitions |
| POST | `/media/upload-initiate/` | user | Initiate direct upload |

## Messaging (`/api/v1/messaging/`)

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| GET/POST | `/` | user | List/create conversations |
| GET | `/unread-count/` | user | Unread count |
| GET | `/<pk>/` | participant | Conversation detail |
| GET/POST | `/<pk>/messages/` | participant | Messages |
| POST | `/<pk>/read/` | participant | Mark read |
| POST | `/<pk>/clear/` | participant | Clear conversation |
| GET/POST | `/blocks/` | user | Block list/create |
| DELETE | `/blocks/<pk>/` | user | Unblock |

## Orders (`/api/v1/orders/`)

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| GET/DELETE | `/cart/` | user | View/clear cart |
| POST | `/cart/items/` | user | Add cart item |
| PATCH/DELETE | `/cart/items/<product_id>/` | user | Update/remove cart item |
| POST | `/checkout/` | user | Checkout |
| GET | `/sales/` | user | Seller sales |
| POST | `/sales/<item_id>/status/` | user | Update fulfilment |
| GET | `/` | user | My orders |
| GET | `/safe-deal/` | user | Safe deals |
| POST | `/<reference>/cancel/` | user | Cancel order |
| GET | `/<reference>/` | user | Order detail |
| POST | `/<reference>/safe-deal/*` | user | Safe Deal actions (confirm payout not shipped) |

## Payments (`/api/v1/payments/`)

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| POST | `/orders/<reference>/initialize/` | user | Initialize order payment |
| GET | `/boost/plans/` | public | Boost plans |
| POST | `/boost/initialize/` | user | Initialize boost payment |
| GET | `/boost/my/` | user | My boosts |
| GET | `/verify/<reference>/` | user | Verify payment with Paystack |
| POST | `/webhook/` | Paystack signature | Paystack webhook |
| GET | `/credit/` | user | Credit account (shell, read-only) |
| GET | `/credit/transactions/` | user | Credit transactions |
| GET | `/referrals/` | user | Referrals (read-only) |
| GET/POST | `/boost/auto-renew/` | user | Auto-renew (create returns 501 not shipped) |
| GET/PATCH/DELETE | `/boost/auto-renew/<pk>/` | user | Auto-renew detail |
| GET/POST | `/pro-sales/` | user | Pro Sales (create returns 501 not shipped) |
| GET/PATCH/DELETE | `/pro-sales/<pk>/` | user | Pro Sales detail |

## Storage (`/api/v1/storage/media/uploads/`)

Direct-upload endpoints for initiating, signing parts, listing parts, completing, and aborting multipart/media uploads. See `NaijaBay/media_uploads.py` and `ENDPOINTS_PROCESS.md`.
