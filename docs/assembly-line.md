# Assembly line planning and costs

## What the batch page uses today

The batch response supplies saved step times, assigned staff and machines, and material quantities. The order supplies the customer and delivery deadline. Inventory supplies current stock by raw material ID. Inventory is checked again when the completion form opens. It is not reserved for this batch.

The planner copies the recipe into each batch when an order is accepted or a stock batch is created. For packaging, add the purchased Bread bag or Cake box to raw materials and include it in the product's Packing step. New batches will include that material. Editing the recipe leaves existing batches unchanged. A new material cannot be added through the existing completion endpoint.

The current API omits the original standard batch size and resource minutes. The frontend matches the product against the order line when possible, otherwise it requires a unique product name. It only estimates rounds and costs when the current step order, names and durations match the saved schedule. Even a match cannot establish historical rates or minutes.

| For 250 loaves at up to 40 per round | Planned time | Finish from an 11:46 am start |
| --- | --- | --- |
| Mixing | 7 × 25 min = 2 h 55 min | 2:41 pm |
| Baking | 7 × 40 min = 4 h 40 min | 7:21 pm |
| Packing | 7 × 30 min = 3 h 30 min | 10:51 pm |

Six rounds produce 40 each and one produces 10. Under the current rule each round takes the full time. The estimate multiplies each assigned worker's hourly rate by the configured employee minutes per round and the round count, then divides by 60. The machine calculation uses machine minutes and its operating rate. Configured resource minutes may differ from the step duration.

## Recommended backend changes

### Preserve historical batch costs and round counts

Extend the existing batch response for list, detail, start, complete and undo. Return the following values when recorded. Leave missing historical values null.

| Field | Source |
| --- | --- |
| `product_id` | Batch product ID |
| `standard_batch_size`, `rounds` | Capture at planning time |
| `steps[].duration_minutes`, `steps[].employee_minutes`, `steps[].machine_minutes` | Capture per round when planning |
| `material_cost_snapshot` | Sum consumed quantity × saved unit cost across consumed lots |
| `labor_cost_snapshot`, `machine_cost_snapshot` | Sum actual resource hours × saved hourly rates |
| `computed_unit_cost` | Total recorded cost divided by good units when positive |

The production service records consumed lots. The current completion flow has no actual worker or machine hours. Capture those hours and the rates applicable to each step before presenting an actual cost. Undo must reverse the corresponding entries. Elapsed wall time alone cannot tell how long a worker or machine was busy.

### Working hours first

Configure the factory timezone, shifts, breaks and closed dates. Decide which operations may pause and which can run unattended. An uninterrupted step needs a suitable window. Preview and acceptance should use the same scheduling rules and flag missed deadlines. Preserve existing plans unless a manager explicitly replans them.

### Overlap only where the product allows it

Keep the current sequence for recipes requiring a complete batch. For a product that allows round-by-round transfer, schedule each round after both its upstream round and the previous round on the same station finish. Also check machine capacity, employee availability and shifts.

For this example, separate workers and machines, immediate transfers, full-duration rounds and continuous availability give a first round of 95 minutes. The six remaining rounds finish 40 minutes apart. Total time is 335 minutes (5 h 35 min), ending at 5:21 pm. The current sequential plan takes 665 minutes (11 h 05 min). The shorter time is an illustration, not the saved schedule.

Supporting overlap requires more than changing planned timestamps. The current completion endpoint starts the next whole step immediately. Track each round's start, completion, material use and output, along with dependencies for undo, before allowing several steps to run at once.
