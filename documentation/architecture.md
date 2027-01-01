# First Due 4.0 · Maintenance and model notes

## Module boundaries

All runtime paths below are relative to `dist/`. The project is one static application with native ES modules. Each versioned module can be changed and tested separately. A release still deploys the application as a unit.

| Owner | Contract |
| --- | --- |
| `maps/sites.mjs` | Site dimensions in metres, compass orientation, room adjacency, sector façades, openings, height, heat loss, slope, tracks and pump positions |
| `scenarios/turnouts.mjs`, `presets.mjs` | Resolve fields, starting conditions, seeded terrain, dispatch, resources, weather and complications |
| `equipment/catalogue.mjs` | Appliance capacity, source limits, pump and hose parameters, branch settings and spray characteristics |
| `core/incident.mjs` | Purely simulated clock, concurrent crew jobs, assignments, trips, resource arrivals, events, dispatch and replay |
| `core/world.mjs`, `delivery.mjs` | Translate scene settings and crew assignments into physical initial conditions, pump loads and applied streams |
| `core/observations.mjs`, `walk.mjs` | Sector evidence, view age, radio reports, movement, boundaries and collisions |
| `physics/` | Hydraulic network, spray distribution, evaporation, compartment fire and vegetation solvers. No policy, browser, difficulty or mentor imports |
| `workflows/FENZ/` | Exercise rules, briefing and handover forms, report assessment, review triggers and feedback |
| `mentor/feedback.mjs` | First independent actions, correction, coaching history and prompt visibility |
| `locations.js`, `locations.css` | Shared bay and cab illustrations, location headings and pre-arrival map controls. The clock, weather and incident type determine the cab view. The live scene takes over at arrival. |
| `graphics/` | Fixed illustrations, schematic map and software-projected 3D exterior. Reads only. The controller accepts user movement separately |
| `interface/` | Browser controls, spoken order parser, clock scheduling, local persistence, review and graphs |
| `replay/records.mjs` | Version manifest, chronological inputs, snapshots, run compatibility and comparison |
| `v2/` | Original residential engine for previous saves. The interface uses the shared location views. Keep the model and replay format frozen. |

The controller takes ten-second steps. Each step applies scheduled changes, resolves active water deliveries, advances the selected world, updates crew tasks and information, evaluates the workflow and records a snapshot. Changing a policy can legitimately change future user decisions. Given the same physical inputs, the solver output should stay the same. A crew eligibility rule can change which inputs are actually executed.

## Updating a practice workflow

1. Confirm the current policy and effective date with an authorised instructor. Record the source and revision in `workflows/FENZ/practice.mjs`. The included reference labels identify training material. None is a guarantee of currency.
2. For a wording change edit the appropriate form label, reminder or signal. For a handover checkbox add a key and label to `checks` plus a matching row in `rules`. Each row specifies evidence ID, phase, label, expected action, reference key, priority and dependencies. The exported `additional` rule demonstrates a complete extra check. It is an exercise variation.
3. For new evidence calculations edit `evaluate.mjs`. Report logic is in `radio.mjs`. Check the raw event can supply that evidence. Use a new action if a genuinely new crew capability is required. Never infer a fact from the absence of a report. Prompt timing is a teaching choice in seconds, with ten-second resolution. Review triggers are in `invalidatesReview`.
4. Increment the practice revision. Run all suites in the README and review a recorded run with both checklists. The change should leave heat, flow and spread untouched for the same delivered inputs. A rubric can assess only what was recorded. A new checkbox appears outstanding on old runs by design.

## Adding a map, scenario or branch

Add compatible residential definitions in `maps/sites.mjs`. The current visual template uses four exterior rooms and a central hall. The four façade pairs are ordered from the viewer's left to right. Provide new artwork or a new geometry adapter for different footprints. The two current buildings share the illustrated elevations. The 3D view uses their actual model dimensions. Vegetation map definitions use a square grid with north at the top. Edit preset overlays in `scenarios/presets.mjs` to reuse the same site. The preset test verifies the field choices on both maps.

Edit `equipment/catalogue.mjs` for tank size, pump capacity, pressure choices, hose bore, friction, rated flows, nozzle pressure and reach. The UI reads the catalogue. Selectable nozzles use an orifice relationship. A different pressure-regulating device needs its own tested hydraulic law. Validate with local pump and branch flow-test sheets before treating a profile as representative. The 25 mm reel and both pump profiles are fictional. The 45 mm markings follow one nominal 5 bar selectable variant. This does not establish what is on any given FENZ appliance.

## Reproducibility

A record contains starting settings, seed, initial mentor setting, workflow snapshot, component revisions and ordered input events. Playback runs the controller again. Movement and clock changes are included. Consecutive waits are compressed without skipping an interrupt. The two comparison traces share the same start time and initial conditions. The shorter trace ends at its own handover. Changing the assessment in the debrief evaluates recorded final evidence without changing the incident or original result.

Increment the affected revision whenever behaviour or data changes. The compatibility check refuses simulation revisions that would silently reinterpret a run. Preserve earlier code through Git and keep an old player available when publishing incompatible changes, as with v2. The manifest records revisions but does not fetch old executable code. An instructor can still inspect the exported text independently. Replay is deterministic within a compatible runtime. Bit-for-bit equivalence across JavaScript engines is not guaranteed.

## Command workflow 2.0

- `workflows/FENZ/practice.mjs` holds timing in seconds, change triggers, practice checks and illustrative response data. `reporting.mjs` runs on incident ticks. Only a non-empty SITREP resets the timer. Timing, completeness and consistency are separate. A full structured report establishes the picture. A shorter report can acknowledge changed information. Unstructured speech and factual accuracy beyond the simulated observations require instructor review.
- The standard 5/30-minute practice setting follows [FENZ F5-03 §4.1, printed page 4](https://www.fireandemergency.nz/assets/Documents/Business-and-Landlords/Building-and-designing-for-fire-safety/F5-03-GD-FFO-on-radio-communications.pdf#page=7). The first clock starts at first sight, including time spent parking. An early update restarts the interval. Deadlines are inclusive. Mentor gives a one-minute cue and simulated FireCom asks once 30 seconds after a missed deadline. Those cue timings are local exercise choices.
- MIPS suppresses routine traffic until a simulated request (IRG p. 75). Rural Level One is an optional vegetation setting using the 2018 handbook §5.2.1 hourly interval for follow-ups. The exercise keeps the initial five-minute window. Verify incident-specific settings with the current local instruction.
- `command.mjs` records briefing, PFA, risk reviews, role acceptance, transfer, closing and individual Mayday actions. In the game the routine countdown freezes during a Mayday. Acknowledgement, rescue coordination, recovery, crew accountability, outcome notification and formal conclusion remain separate. This sequence, the simplified BA controls and monitor represented by a single line are practice abstractions.
- `resources.mjs` treats additional alarms as illustrative minimum pump totals. Never infer actual notification recipients from these totals. K11 requests, attached units and arrival are tracked independently. The 4×4 choice delays the primary pump crew two minutes. Taking both vehicles records one shared crew. The second pump reports as 757. Tankers provide a common simplified feed. Ladders and external services track attendance only. Power requires a separate isolation check.
- The browser stores local exercise inputs. Opening a completed 3.x record uses its stored checklist. Resuming or branching a 3.x record uses the revised workflow and can show gaps in newly separate actions. New runs retain independent scene physics and reporting state.
- Short drills use narrative time jumps and self-review. The recurring clock applies to the two live fire simulations. Clinical handover remains separate from the medical FireCom report. The names, patient details, cross streets and callsigns are fictional exercise data.

## Physics and uncertainty

- **Water** uses Darcy–Weisbach loss, static head, a quadratic pump droop curve and parallel hose legs solved by pressure bisection. Demand is limited by the external feed plus the remaining tank. The engine uses the tank to cover a deficit. There is no automatic refill, pump cavitation, priming or water hammer. The exercise feed from a water carrier is simplified.
- **Suppression** partitions available mass between fuel, droplets and bypass by range, pattern, wind and obstruction. Wetting changes the fuel response. Available thermal energy limits evaporation. Spray entrainment changes mixing. Target selection within a sector and deposition efficiency are approximations. There is no detailed nozzle, glass penetration or droplet trajectory calculation.
- **Structure** uses one-second substeps, upper and lower temperatures, soot, vapour, an estimated layer height, a room-average oxygen balance, fuel-limited growth and transfer through connected rooms. Exposure can initiate secondary fire, window failure, reignition and loss of structural integrity. These are illustrative correlations. There is no structural analysis, combustion chemistry, CFD or tenability model.
- **Vegetation** uses 400 cells of 4 m per side. Available fuel, cover, fine fuel moisture, slope, rain and wind affect neighbour ignition. Cells consume fuel and retain heat, smoke and applied water. Modelled intensity uses heat yield, fuel per area and forward rate. Plumes and fire effects are illustrative. Spotting, crown fires, regional weather forecasts and off-map spread are outside this model. Crossing the boundary keeps the fire-control check open.
- **Before arrival** the bay and officer’s seat are illustrations. The roads are fictional. Daylight runs from 06:00 to 19:59 on the exercise clock. The windscreen reflects the weather setting. The dashboard tablet opens the same schematic map as the station view. Choosing a spot is provisional until arrival. No sector observation is recorded by opening the map.
- **Presentation** uses separate sector observations and a first-person exterior camera. The map is schematic. Walking cannot enter the building or burning plot. A radio report leaves the visual observation at its previous time. On the flat and uniformly sloping vegetation maps, observations and drawing share the same camera projection. Flames and drifting smoke can be visible across sector boundaries. Seeing them does not count as visiting another viewpoint or change where a crew applies water. The renderer does not trace occlusion by individual plants or measure smoke concentration.
- **Difficulty** selects complications. Easy has no scheduled disruption, Medium introduces a wind or access change and Hard adds a supply interruption if connected. A hard search can escalate to a Mayday under adverse conditions. The same fire equations apply at all levels. Severe starting conditions can still overwhelm a crew on Easy.

Tests protect deterministic behaviour and trends, not physical accuracy. Before formal training use measured flow and nozzle data, controlled compartment and plot burns, ventilation and wind variations, and independent review of both physical response and current operational guidance.

## Background material

The supplied Incident Response Guide (2024-11, pp. 4–6 and 68–74), Incident Management – Command and Control transition edition, Station Officer Incident Ground Supervision study guide, Respiratory Protection Equipment guide and Rural Fire Management Handbook informed the practice exercises. They are not redistributed.

- [NIST CFAST](https://pages.nist.gov/cfast/) gives background on multi-compartment zone modelling. First Due implements its own simplified equations.
- [FENZ release of NZFS fire suppression material](https://www.fireandemergency.nz/assets/Documents/Files/Water-usage-in-fighting-house-fires-residential-housing.pdf) provides historical equipment context.
- [TFT nozzle tables](https://webdataapi.tft.com/documents/liu-330_12.pdf#page=13) give examples of rated flow and pressure combinations.
- [Working safely at vegetation fires](https://www.fireandemergency.nz/assets/Documents/Farms-rural-properties/Working-safely-at-vegetation-fires-Study-Guide.pdf) describes fuel, weather and terrain considerations.
