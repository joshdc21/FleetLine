# FleetLine - admin (operator) frontend guide

How to build the operator pages against the FleetLine API, with most of the detail on **handover**: the car outline, dated photos and the pickup vs return comparison. Handover is the headline feature of the project.

General rules (base URL, dates, money, error shapes, uploads) are in [`FRONTEND.md`](FRONTEND.md). Every field is in Swagger (`/docs`, tag **admin**). Runnable examples are in [`api.http`](api.http), sections 5, 6, 9 and 10.

## 1. Login and session

```http
POST /auth/admin/login
{ "username": "operator", "password": "admin123" }
```
→ `{ accessToken, tokenType: "Bearer", expiresIn: "7d", admin: { id, username, name, role } }`

- Send `Authorization: Bearer <accessToken>` on every `/admin/*` call.
- `role` is `super_admin` or `operator`. Both can use every admin page today, so you do not need to hide anything by role.
- `401` means the token expired or the account was disabled: go back to login. `403` means a customer or driver token was used: also go back to login.

## 2. Pages

| Page | Endpoints |
|---|---|
| Dashboard / bookings list | `GET /admin/bookings?status=&bookingCode=` |
| Booking detail | `GET /admin/bookings/:id` |
| **Handover: pickup** | section 3 |
| **Handover: return** | section 4 |
| **Compare** | `GET /admin/bookings/:id/inspections/compare` (section 5) |
| Inspections (all photos) | `GET /admin/bookings/:id/inspections` |
| Customers | `GET/POST /admin/users`, `GET/PATCH/DELETE /admin/users/:id` (section 7) |
| Cars | `GET/POST /admin/cars`, `PATCH/DELETE /admin/cars/:id` (section 7) |
| Drivers | `GET/POST /admin/drivers`, `PATCH/DELETE /admin/drivers/:id`, `POST /admin/drivers/:id/license` (section 7) |
| Live map | `GET /admin/tracking`, `GET /admin/tracking/:bookingId` (section 8) |
| Run reminders (booth button) | `POST /admin/notifications/run` |

### Bookings list
- `GET /admin/bookings` returns an array ordered by start date (max 200). Filters:
  - `status`: `pending_payment`, `confirmed`, `in_progress`, `completed`, `cancelled`, `expired`;
  - `bookingCode`: exact match, case-insensitive. The customer shows this code at the desk, so add a "find by code" box.
- Each item is a full booking plus `customer { id, name, email, phoneNumber }`. Useful columns: code, customer, car (`car.brand car.model`, `car.licensePlate`), `startDate` to `endDate`, `withDriver` / `driver.name`, `status`, `depositStatus`.
- Suggested tabs:

  | Tab | Filter |
  |---|---|
  | Ready for pickup | `status=confirmed` |
  | On the road | `status=in_progress` |
  | Unpaid | `status=pending_payment` |
  | History | `completed`, `cancelled`, `expired` |

### Booking detail
`GET /admin/bookings/:id` returns the same shape as one list item, plus `extensions[]`. Show:
- the price lines from `price.lines` (rental and refundable deposit on separate lines);
- `paymentExpiresAt` while unpaid;
- `pickedUpAt` and `returnedAt`;
- `depositStatus` and `depositNote`.

Which handover button to show depends on the status:

| `status` | Button |
|---|---|
| `confirmed` | **Start pickup** |
| `in_progress` | **Start return** (and **Compare**) |
| `completed` | **Compare** (read-only) |
| anything else | none |

## 3. Handover: pickup (step by step)

The flow is always: **start → add photos per zone → complete**.

```
confirmed ──start pickup──► open pickup inspection ──add marks (≥1)──► complete pickup ──► in_progress
```

### Step 1: start the pickup inspection
```http
POST /admin/bookings/:id/inspections/pickup
{ "notes": "Fuel full, 42,180 km" }          // optional, max 2000 chars
```
- Returns an `InspectionDto`:
  ```json
  { "id": 31, "bookingId": 12, "type": "pickup",
    "performedBy": { "id": 1, "name": "Booth Operator" },
    "notes": "Fuel full, 42,180 km", "completedAt": null, "createdAt": "...",
    "marks": [] }
  ```
- **Idempotent.** Calling it again returns the same open inspection with the marks already added. Call it every time the handover screen opens, which makes resuming after a page refresh free. Sending `notes` again updates them.
- `409` when the booking is not `confirmed` (the message says which status it is in), or when the pickup was already completed.
- Keep `id`: you need it to add marks.

### Step 2: the car outline and the marks

Draw a car seen from above, with one tappable area per zone. Use these exact values. The names are side-neutral on purpose (driver side / passenger side), so they work for any steering side:

| Zone | Where on the outline |
|---|---|
| `front_bumper` | front edge |
| `hood` | front, between the bumper and the windshield |
| `windshield` | front glass |
| `roof` | middle |
| `trunk` | rear, behind the roof |
| `rear_bumper` | rear edge |
| `driver_door` / `passenger_door` | front doors, left / right |
| `rear_driver_door` / `rear_passenger_door` | rear doors, left / right |
| `driver_mirror` / `passenger_mirror` | small areas beside the front doors |
| `interior` | a separate button or icon (seats, dashboard) |

Suggested top-view layout (driver side on the left, for Indonesian right-hand-drive cars):
```
                 [ front_bumper ]
                 [    hood      ]
 [driver_mirror] [  windshield  ] [passenger_mirror]
 [driver_door  ] [              ] [passenger_door  ]
 [rear_driver_ ] [     roof     ] [rear_passenger_ ]
 [   door      ] [              ] [   door         ]
                 [    trunk     ]
                 [ rear_bumper  ]
                                          ( interior )
```

When a zone is tapped, open a sheet:
- **Photo:** required. On phones use `<input type="file" accept="image/*" capture="environment">` to open the back camera.
- **Damage?** A toggle that sets `hasDamage`.
- **Damage type:** `scratch`, `dent`, `crack`, `stain` or `other`. Show it only when damage is on, and make it required then.
- **Note:** optional, max 500 characters, e.g. "3 cm scratch below the handle".

Send it as multipart:
```js
const form = new FormData();
form.append('zone', 'driver_door');
form.append('hasDamage', 'true');            // text "true" / "false"
form.append('damageType', 'scratch');        // only when hasDamage is true
form.append('note', '3 cm scratch below the handle');
form.append('photo', file);                  // File from the input / camera
await fetch(`${API}/admin/inspections/${inspectionId}/marks`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },  // no Content-Type: the browser sets the boundary
  body: form,
});
```
- `201` returns a `MarkDto`: `{ id, zone, hasDamage, damageType, note, photoUrl, takenAt }`. **`takenAt` is the server time the photo was recorded. It is the "dated" proof**, so show it under the thumbnail (in Jakarta time).
- **Photos:**
  - JPEG, PNG or WebP, max 5 MB.
  - Too big gives `413`, wrong type gives `415`, a missing photo gives `400`.
  - Phone photos are often over 5 MB: resize on the client before uploading (e.g. draw onto a canvas at max 1600 px, `canvas.toBlob(cb, 'image/jpeg', 0.8)`).
- **Zones:**
  - A zone can have several marks (several photos, or several damages). Show a counter badge on the zone.
  - Colour zones with `hasDamage` red, zones with only intact photos green, and untouched zones grey.
  - Marks cannot be edited or deleted: they are evidence. For a mistake, add another photo with a note saying so.
- **Recommended UX:** photograph every zone, not only damaged ones. An intact pickup photo is what proves new damage later. A "x / 13 zones photographed" progress bar helps.

### Step 3: complete the pickup
```http
POST /admin/bookings/:id/pickup
{ "notes": "Keys handed over" }               // optional, replaces the inspection notes
```
- `200` returns the updated booking: `status: "in_progress"`, `pickedUpAt` set. If the booking has a driver, the driver becomes `on_trip`.
- `409` when:
  - the booking is not `confirmed`;
  - the pickup inspection was not started;
  - **no photo was added yet** (at least one is required);
  - the pickup was already completed.
- Ask for confirmation first ("Hand over the car? Photos can no longer be added to the pickup record").

## 4. Handover: return (step by step)

```
in_progress ──start return──► open return inspection ──add marks (≥1)──► compare ──► complete return (deposit decision) ──► completed
```

1. **Start:** `POST /admin/bookings/:id/inspections/return` (`{ notes? }`).
   - Needs `in_progress`.
   - Idempotent, like pickup.
2. **Add marks:** exactly like pickup, using the return inspection `id`.
   - Show the **pickup photo of the same zone** next to the camera button, so the operator frames the same shot. Get it from `GET /admin/bookings/:id/inspections`, where `pickup.marks` is filtered by zone.
3. **Compare:** open the compare screen (section 5) with the customer before deciding on the deposit.
4. **Complete with the deposit decision:**
   ```http
   POST /admin/bookings/:id/return
   { "depositDecision": "refund" }
   { "depositDecision": "withhold", "depositNote": "New dent on rear bumper (see return photo)" }
   ```
   - `depositNote` is **required** for `withhold`. Optional notes go in `notes`.
   - `200` returns the booking with:
     - `status: "completed"`
     - `returnedAt`
     - `depositStatus: "refunded"` or `"withheld"`
     - `depositNote`
   - The driver (if any) becomes `available` again.
   - The refund itself is **not** automated (Midtrans sandbox): the status only records the decision. Say so in the UI ("Refund to be processed manually").
   - `409` when:
     - the booking is not `in_progress`;
     - the return inspection was not started, or has no photo;
     - it is already completed;
     - `reason: "extension_pending"`: the customer has an unpaid extension. They must pay it, or wait until it expires (`GET /admin/bookings/:id` shows `extensions[]` and their status).
   - Suggest a default: if the compare `summary.new_damage > 0`, preselect **withhold**; otherwise **refund**.

## 5. Compare screen (the headline)

```http
GET /admin/bookings/:id/inspections/compare
```
(The customer sees the same data at `GET /bookings/:id/inspections/compare`.)

```json
{
  "bookingId": 12, "bookingCode": "FL-7K3Q9M",
  "pickupCompletedAt": "2026-12-10T02:05:00Z",
  "returnCompletedAt": null,
  "zones": [
    { "zone": "driver_door", "status": "pre_existing",
      "pickup": [ { "id": 5, "hasDamage": true, "damageType": "scratch", "note": "3 cm", "photoUrl": "...", "takenAt": "2026-12-10T02:01:12Z" } ],
      "return": [ { "id": 9, "hasDamage": true, "damageType": "scratch", "note": null, "photoUrl": "...", "takenAt": "2026-12-12T01:40:03Z" } ] },
    { "zone": "rear_bumper", "status": "new_damage", "pickup": [ ... ], "return": [ ... ] },
    { "zone": "roof", "status": "clear", "pickup": [], "return": [] }
  ],
  "summary": { "pre_existing": 1, "new_damage": 1, "clear": 11 }
}
```

- `zones` always contains **all 13 zones** in a fixed order, so you can colour the whole outline from it. Photos inside a zone are oldest first.
- Status per zone:

  | Status | Meaning | Suggested colour |
  |---|---|---|
  | `pre_existing` | Damage was already flagged at pickup: the renter is **not** responsible | amber |
  | `new_damage` | Damage flagged only at return | red |
  | `clear` | No damage flagged on either side | green / grey |

- **Layout:** the outline on top, coloured by status, plus the summary counts. Tapping a zone opens a two-column view: **Pickup** on the left, **Return** on the right. Each photo shows its `takenAt` (e.g. "Thu 10 Dec 2026, 09:01 WIB"), the damage type and the note. Tap to view full size.
- The compare works as soon as a pickup exists. Before the return is done, the right column is simply empty.
- This screen settles the question "was this scratch already there?" at the desk. Make the dates and photos big and clear.

## 6. Status cheat sheet

| Booking `status` | Meaning | Operator action |
|---|---|---|
| `pending_payment` | Waiting for payment (2-hour window) | none (it expires automatically) |
| `confirmed` | Paid, before pickup | **pickup** |
| `in_progress` | Car with the customer | **return**, compare, live map |
| `completed` | Returned | compare (read-only) |
| `cancelled` / `expired` | Not going ahead | none |

`depositStatus`: `unpaid` → `held` (paid) → `refunded` | `withheld`.

## 7. Customers, cars, drivers (CRUD)

All three follow the same pattern. **Delete is a soft delete** and is refused with `409` while the record has a pending, confirmed or ongoing booking. The body then has `reason` and `activeBookings`. Show the message and offer the softer option instead:

| Resource | Soft option | 409 `reason` |
|---|---|---|
| Customer | Disable: `PATCH { isActive: false }` | `user_has_active_bookings` |
| Car | Hide: `PATCH { isActive: false }` | `car_has_active_bookings` |
| Driver | Retire: `PATCH { isActive: false }` | `driver_has_active_bookings` |

### Customers
- **List:** `GET /admin/users?search=&isActive=&page=1&limit=20` returns `{ items, total, page, limit }`.
  - `search` matches name, email or phone; `limit` is at most 100.
  - Build the pager from `total`.
- **Detail:** `GET /admin/users/:id` returns the profile plus:
  - `hasPassword`, `googleLinked`, `isActive`;
  - `identityDocuments[]` and `drivingLicense` (with photo URLs);
  - `bookings { total, active }`.
- **Create:** `POST /admin/users` `{ name, email, password (8-72), phoneNumber? }`. `409` if the email is taken.
- **Edit:** `PATCH /admin/users/:id` with any of these:
  - `name`, `email`;
  - `phoneNumber` (`""` removes it);
  - `isActive` (false locks the user out at once);
  - `password` (reset).
- **Delete:** `DELETE /admin/users/:id` gives `204`. It also removes their ID documents and Google link.

### Cars
- **List:** `GET /admin/cars` returns all cars including hidden ones (`isActive: false`).
- **Create:** `POST /admin/cars` (JSON, or multipart with `photo`). Fields:
  - `brand`, `model`, `year`, `licensePlate` (unique, `409`), `color`;
  - `size` (`compact|sedan|suv|mpv|van`), `fuelType` (`petrol|diesel|electric|hybrid`), `transmission` (`manual|automatic`);
  - `seats`;
  - `dailyPrice` and `depositAmount` (integer IDR).
- **Edit:** `PATCH /admin/cars/:id` with any subset (multipart if you send a new `photo`).
- **Delete:** `DELETE /admin/cars/:id` gives `204`. The plate can then be used for a new car.

### Drivers
- **List:** `GET /admin/drivers` returns each driver with `username`, `status` (`available|on_trip|off_duty`), `isActive` and `drivingLicense`.
- **Create:** `POST /admin/drivers` (multipart) with `name`, `phoneNumber`, `username` (3-50, `a-z 0-9 . _ -`, unique), `password` (8-72) and an optional `photo`. Give the username and password to the driver: they log in to the driver app with them.
- **Licence:** `POST /admin/drivers/:id/license` (multipart) with `number`, `issueDate`, `expiryDate` (`YYYY-MM-DD`), optional `issuingCountry` (default `ID`) and a required `photo`. A driver needs a licence.
- **Edit:** `PATCH /admin/drivers/:id` with `status`, `isActive`, `username`, or `password` (reset).
- **Delete:** `DELETE /admin/drivers/:id` gives `204`. The driver can no longer log in.

## 8. Live map (simulated)

- `GET /admin/tracking` returns:
  - `simulated: true` and `label`;
  - `route` (the whole loop as `[{ lat, lng }]`);
  - `vehicles[]`, one per rental in progress: `{ bookingId, bookingCode, car, driverName, position { lat, lng }, headingDeg, progress, at, pickedUpAt }`.
- `GET /admin/tracking/:bookingId` returns one vehicle. After the return it has `active: false` and stays frozen at the return position.
- Poll every 3-5 s. Draw the route as a polyline (e.g. Leaflet + OpenStreetMap tiles) and the cars as markers rotated by `headingDeg`.
- **Always show `label`** (e.g. "Simulated route - demo data"). There is no real GPS.

## 9. Booth demo for the operator

Demo data from the seed:
- `FL-DEMO-RTRN` is **in progress**. Its pickup already photographed a scratch on the `driver_door`. Open it to:
  1. start the return;
  2. photograph the driver door again (scratch, marked as damage) and the rear bumper (a new dent);
  3. open the compare: `driver_door` shows **pre_existing** and `rear_bumper` shows **new_damage**;
  4. complete the return with **withhold** and a note.
- `FL-DEMO-WKND` is confirmed for next weekend, so you can show **Start pickup** on it.
- Run `POST /admin/notifications/run` to show the reminders without waiting for the cron.

Re-running the seed resets these bookings.
