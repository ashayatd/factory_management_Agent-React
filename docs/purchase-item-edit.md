# Edit a purchase item

## Pending items

Use `PATCH /tenant/purchase/item/{item_id}` with the item ID from `purchase.items[].id`. The browser uses the existing `/api` proxy and the manager's bearer token.

### Request

Send a JSON object with only the changed fields. For example, to correct Sugar to 50 kg and clear its expiry date, send the following body.

```json
{
  "received_qty": "50",
  "expiry_date": null
}
```

| Field | Validation |
| --- | --- |
| `item_name` | Trimmed string, 1–150 characters |
| `base_unit` | One of `kg`, `g`, `l`, `ml`, `m`, `pcs` |
| `unit_cost` | Decimal string, zero or greater |
| `received_qty` | Decimal string, greater than zero |
| `expiry_date` | ISO date (`YYYY-MM-DD`) or `null` to remove the date |

Send decimals as strings with 1–10 whole digits and, if a decimal point is present, 1–4 fractional digits. The frontend converts `.6` to `"0.6"` and `50.` to `"50"` before sending. Omitted fields stay unchanged. Only `expiry_date` accepts `null`. The API rejects unknown fields, including IDs, `remaining_qty` and totals.

### Save and respond

1. Look up the item through its purchase for the authenticated manager's business. Lock it in the same transaction as the update to prevent a race with adding it to stock.
2. Allow edits only while `raw_material_id` is null. When `received_qty` changes, set `remaining_qty` to the new quantity in the same transaction. The item stays pending.
3. Return HTTP 200 with the updated `PurchaseItemResponse`. The frontend reloads the purchase after success and recalculates totals from the saved items.

Example response for an item with ID 12 follows.

```json
{
  "id": 12,
  "raw_material_id": null,
  "item_name": "Sugar",
  "base_unit": "kg",
  "unit_cost": "44.0000",
  "received_qty": "50.0000",
  "remaining_qty": "50.0000",
  "expiry_date": null
}
```

| HTTP status | Response |
| --- | --- |
| 401 | Existing manager authentication error |
| 404 | `{"detail":"Purchase item not found"}` for missing items or another business's items |
| 409 | `{"detail":"This item is already in stock and cannot be edited."}` |
| 422 | Standard FastAPI field validation errors |

## Unused stock

`GET /tenant/purchase/{purchase_id}` returns `editable_stock_item_ids` alongside `items`. The purchase page shows **Edit** next to **Stocked** only for IDs in this list. Servers that omit the list support pending edits only.

Use `PATCH /tenant/purchase/item/{item_id}/stocked` for a correction. Send one or more of `unit_cost`, `received_qty` and `expiry_date` using the same validation as above. The item name, base unit and linked material stay fixed.

For example, if the invoice says ₹200 for 400 pieces, the price per piece is ₹0.50. To change just the price, send the following body.

```json
{
  "unit_cost": "0.50"
}
```

The server locks the manager's lot and checks that the full received quantity remains and no production usage record references it. A manual recount cannot override a production record. If the lot is ineligible, the API returns HTTP 409 and the page refreshes its list of editable items.

A successful correction returns the updated `PurchaseItemResponse` with HTTP 200. A price correction preserves the stock count. Changing the received quantity updates the remaining quantity in the same transaction. An expiry correction may change how much stock counts as available.

Use the inventory lot endpoint for a physical recount. It changes the amount left in stock without changing the original quantity or purchase total.
