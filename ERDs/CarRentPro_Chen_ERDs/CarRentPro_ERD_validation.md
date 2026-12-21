# CarRentPro — Chen ERD validation report

Generated from the module specification (entity list, PKs and FK endpoint [min,max] pairs). Each check below was run automatically by reading the exported SVG back and by checking the drawing geometry.

| Check | Admin | Customer | Driver | Maintenance |
|---|---|---|---|---|
| Entity rectangles (drawn / required) | 28 / 28 ✔ | 15 / 15 ✔ | 14 / 14 ✔ | 17 / 17 ✔ |
| Each entity drawn exactly once | ✔ | ✔ | ✔ | ✔ |
| Relationship diamonds (drawn / FKs) | 66 / 66 ✔ | 37 / 37 ✔ | 35 / 35 ✔ | 43 / 43 ✔ |
| One diamond per FK, correct parent & child | ✔ | ✔ | ✔ | ✔ |
| Connectors (drawn / 2 × FKs) | 132 / 132 ✔ | 74 / 74 ✔ | 70 / 70 ✔ | 86 / 86 ✔ |
| Diamonds with both ends connected | 66 / 66 ✔ | 37 / 37 ✔ | 35 / 35 ✔ | 43 / 43 ✔ |
| Endpoint markers match spec [min,max] | 132 / 132 ✔ | 74 / 74 ✔ | 70 / 70 ✔ | 86 / 86 ✔ |
| PK attributes underlined (incl. composite) | 29 / 29 ✔ | 15 / 15 ✔ | 14 / 14 ✔ | 18 / 18 ✔ |
| Attribute ovals drawn | 56 | 41 | 40 | 48 |
| One connected graph | ✔ | ✔ | ✔ | ✔ |
| Connector ends on its diamond / entity | ✔ | ✔ | ✔ | ✔ |
| Overlapping shapes (entities, diamonds, ovals, legend) | 0 | 0 | 0 | 0 |
| Lines through shapes | 0 | 0 | 0 | 0 |
| Overlapping connector segments | 0 | 0 | 0 | 0 |
| Junction-like touches | 0 | 0 | 0 | 0 |
| Crossings (all drawn as hops) | 102 | 26 | 25 | 46 |
| Cardinality label collisions | 0 | 0 | 0 | 0 |
| Text overflowing its shape | 0 | 0 | 0 | 0 |
| Objects outside the canvas | 0 | 0 | 0 | 0 |
| draw.io file: entities / diamonds / connectors | 28 / 66 / 132 | 15 / 37 / 74 | 14 / 35 / 70 | 17 / 43 / 86 |
| PDF pages | 1 | 1 | 1 | 1 |
| Canvas (px) | 3960 × 1730 | 2860 × 1570 | 2420 × 1570 | 2860 × 1570 |

## Notes

- Cardinality uses the instructor convention: only **1** or **N** beside each entity end. A hollow circle at that end means minimum 0, and no circle means minimum 1. Values were converted from the spec's [min,max] pairs.
- Parallel relationships between the same two entities (e.g. the five Employees–Bookings FKs, pickup/return branch) each have their own diamond on a separate track.
- The recursive PaymentTransactions FK (*parent transaction*) has one diamond with two connectors labelled *parent role* (1, min 0) and *child role* (N, min 0).
- Attributes: Admin shows the compact set (all PKs plus one non-key attribute). Customer, Driver and Maintenance also show the optional extras, since they stayed readable.
- Line crossings are drawn as small hops so they cannot be mistaken for junctions. The tests also confirm that no connector bends or ends on another connector.
- The diagrams show schema-level FK constraints only. They do not model SQL triggers, stored procedures, check constraints or temporal business rules, which are documented separately.
- Zoom test: the PDFs were rasterised at 144 dpi and inspected in close-up crops. Text stays inside shapes, and no labels are clipped or hidden.
