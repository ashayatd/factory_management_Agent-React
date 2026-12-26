Yes, my mistake: you asked for the pages, and I set up the whole frontend project too. You can keep the folder or delete it, because the backend doesn't depend on it.

Written for: you, and the agent chat that will build the pages.

# LALA's side (`/tenant`)

**1. Login** (`/tenant/login`)
- **For:** LALA enters the app with email and password.
- **After login:** open Orders. Show a wrong password message on the page itself.
- **API:** `POST /auth/manager/login`

**2. Register** (`/tenant/register`)
- **For:** creating a new factory and its first manager.
- **Form:** business name, category, LALA's name, email, mobile (optional), password (at least 8 characters).
- **After saving:** go to Login.
- **API:** `POST /auth/manager/register`

**3. Employees** (`/tenant/employees`)
- **For:** the list of workers who can be put on a manufacturing step.
- **Shows:** name, skill, pay per hour, status.
- **LALA can:** add an employee with name, mobile, skill, pay per hour and password. Editing isn't available yet.
- **API:** `GET /tenant/employee`, `POST /tenant/employee/create`

**4. Machines** (`/tenant/machines`)
- **For:** the machines used in production.
- **Shows:** name, running cost per hour, capacity per batch, status, notes.
- **LALA can:** add, edit, and set the status to available, maintenance or retired.
- **API:** `GET` and `POST /tenant/machine`, `PATCH /tenant/machine/{id}`

**5. Purchases** (`/tenant/purchases`)
- **For:** recording what LALA bought from a vendor.
- **Shows:** vendor, date, items, newest first.
- **LALA can:** add a purchase with vendor name, mobile, notes and one or more items. Each item has a name, unit, cost per unit, quantity and expiry date (optional).
- **API:** `GET` and `POST /tenant/purchase`

**6. Purchase detail** (`/tenant/purchases/:purchaseId`)
- **For:** one purchase, its receipt, and moving its items into stock.
- **LALA can:** upload or open a receipt (photo or PDF, up to 10 MB), and press "Add to raw material" on each item.
- **Important:** an item is **not in stock until it is added**. LALA picks an existing material with the same unit, or creates a new one.
- **API:** `GET /tenant/purchase/{id}`, `POST /tenant/purchase/{id}/media`, `GET /tenant/purchase/{id}/media/{media_id}`, `POST /tenant/purchase/item/{item_id}/raw-material`
- **Purchase corrections** use `PATCH /tenant/purchase/item/{item_id}` for pending items. For unused stock with the full quantity remaining, use `PATCH /tenant/purchase/item/{item_id}/stocked` to correct the unit cost, quantity or expiry date. See [the API contract](docs/purchase-item-edit.md).

**7. Raw materials** (`/tenant/raw-materials`)
- **For:** seeing how much raw material is left.
- **Shows:** name, total stock, minimum stock. Mark low stock clearly, and show minus stock in red.
- **LALA can:** open a material to see its lots with expiry dates, correct what is left in a lot, and change the name or minimum stock.
- **API:** `GET /tenant/inventory`, `GET /tenant/inventory/low-stock`, `GET /tenant/inventory/{id}/lots`, `PATCH /tenant/inventory/lot/{lot_id}`, `PATCH /tenant/raw-material/{id}`

**8. Products** (`/tenant/products`)
- **For:** everything the factory makes and sells.
- **Shows:** name, SKU, batch size, price, shelf life, active or inactive.
- **LALA can:** add, edit, and make a product active or inactive. Products are never deleted, and customers see only active ones.
- **API:** `GET` and `POST /tenant/product`, `PATCH /tenant/product/{id}`

**9. Product detail** (`/tenant/products/:productId`)
- **For:** defining **how the product is made**. Orders can be planned only after this is filled.
- **Shows:** the steps in order, such as Mixing → Baking → Packing, with the raw materials inside each step.
- **LALA can:**
  - Add, edit, reorder and delete steps. A step has a name, total minutes, skill, machine and its minutes, number of employees and their minutes, and the usual team.
  - Add, edit and remove the raw materials of each step, with quantity and wastage %.
- **Important:** step minutes are for **one batch**, but material quantity is for **one unit**. Write this next to the fields. Deleting a step also deletes its materials, so ask first.
- **API:** `GET /tenant/product/{id}`, plus the `/steps` and `/recipe` APIs under it

**10. Orders** (`/tenant/orders`)
- **For:** all orders from customers, newest first. This is LALA's main page.
- **Shows:** order number, customer, deadline, amount, status, and progress such as 2 of 4 steps. Add a filter by status.
- **LALA can:** open an order, or create one for a phone or walk-in customer with name, mobile, deadline and items.
- **API:** `GET` and `POST /tenant/order`

**11. Order detail** (`/tenant/orders/:orderId`)
- **For:** LALA's decision on one order. The buttons depend on the status:

| Status | LALA can |
|---|---|
| New (`generated`) | Accept, reject with a reason, cancel with a reason |
| Accepted | Open its batches, cancel with a reason |
| In process | Open its batches |
| Ready | Deliver |
| Delivered, rejected, cancelled | Only read it |

- **Accepting:** for each item, LALA chooses "make it" with a start time, or "give from stock". The page shows the steps with the usual team, machine, times and warnings. LALA can change them, check again, then accept.
- **Delivering:** show the current stock next to the ordered quantity. If only 97 of 100 are ready, LALA can deliver 97 or make 3 more first.
- **Important:** warnings never block LALA.
- **API:** `GET /tenant/order` (find the order by its ID), then `/plan`, `/accept`, `/reject`, `/cancel` and `/deliver` under `/tenant/order/{id}`

**12. Assembly line** (`/tenant/batches`)
- **For:** seeing all production at once.
- **Shows:** batch code, product, quantity, order number, status, running step, and progress.
- **LALA can:** filter by status, open a batch, or make products for stock without an order (product, quantity, start time, then check the plan and create).
- **API:** `GET` and `POST /tenant/batch`, `POST /tenant/batch/plan`

**13. Batch detail** (`/tenant/batches/:batchId`)
- **For:** running one batch step by step. An employee tells LALA the step is done, and LALA marks it here.
- **Shows:** every step with its team, machine, materials, planned and real times, and status.
- **LALA can:**
  - Start the batch.
  - Complete the running step, and correct who worked, the machine or the material used.
  - Undo the last completed step, until the order is delivered.
- **Important:** completing a step takes its raw material out of stock. The last step also asks for the good and scrap quantity. Show the warnings straight after completing, because the server doesn't send them again.
- **API:** `GET /tenant/batch/{id}`, `POST /tenant/batch/{id}/start`, `POST /tenant/batch/step/{step_id}/complete` and `/undo`

**14. Finished product stock** (`/tenant/product-stock`)
- **For:** how many finished products are available to sell.
- **Shows:** product, quantity in stock, promised to orders, and free (stock minus promised).
- **LALA can:** correct the quantity after counting.
- **API:** `GET /tenant/product-stock`, `PATCH /tenant/product-stock/{product_id}`

# Customer side (`/customer`)

**15. Login** (`/customer/login`)
- **For:** the customer enters with email and password, then goes to Products. This login is separate from LALA's.
- **API:** `POST /customer/login`

**16. Register** (`/customer/register`)
- **For:** creating a customer account with name, email, mobile (optional) and password. Then go to Login.
- **API:** `POST /customer/register`

**17. Products** (`/customer/products`)
- **For:** browsing what can be ordered, grouped by factory. It needs a login.
- **Shows:** product name, price, shelf life.
- **Customer can:** choose a quantity and add it to the cart.
- **API:** `GET /customer/product`

**18. Cart** (`/customer/cart`)
- **For:** checking the items and placing the order.
- **Shows:** items, quantities, prices and total.
- **Customer can:** change quantities, remove items, choose a delivery deadline, and place the order.
- **Important:** one order can have products from **one factory only**. The cart stays in the browser until the order is placed.
- **API:** `POST /customer/order`

**19. My orders** (`/customer/orders`)
- **For:** tracking orders.
- **Shows:** factory, items, amount, deadline, status, and progress such as "2 of 4 steps done". If an order was rejected or cancelled, show the reason. If fewer were delivered, show that quantity.
- **Customer can:** cancel with a reason, until production starts.
- **API:** `GET /customer/order`, `POST /customer/order/{id}/cancel`

**20. My profile** (`/customer/profile`)
- **For:** seeing and changing name and mobile. The email can't be changed.
- **API:** `GET` and `PATCH /customer/profile`

# On every page
- A menu for that side, with Logout.
- Clear messages for loading, an empty list and errors.
- It must work on a phone, because LALA may use it on the factory floor.

I suggest building them in the order LALA uses them: 1–4, 5–7, 8–9, 10–11, 12–14, then the customer side.
