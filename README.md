# First Due · Officer simulator 3.8

A browser-based training exercise for New Zealand station officers, from the turnout message to handover and crew readiness. All incidents are fictional. There is no connection to dispatch or live incidents.

## Run locally

Serve the static site from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [First Due](http://127.0.0.1:8000/), [Residential](http://127.0.0.1:8000/house.html) or [Vegetation](http://127.0.0.1:8000/house.html?scene=vegetation). Use a modern browser with ES modules. There is no build step, service key or package installation. Opening the HTML directly from disk can prevent module loading.

## Practise an incident

1. Choose Residential or Vegetation. Under **Customise** choose a map and a practice scenario. Lock individual settings and randomise the rest, or take a blind turnout with **Surprise me**. A run records its resolved conditions and a seed for the terrain.
2. Choose the learning clock, real time or 4×. Mentor prompts can be turned off. Additional handover practice is a local variation that adds a follow-up question.
3. Receive the turnout in the appliance bay. Brief the crew and select **K1 · Make mobile** to respond. Tap the cab tablet or **Scene map** to check the approach and select a pump position. **Arrive on scene** opens the first live sector view. Walking to a viewpoint takes time. A crew report updates written evidence. The last view of a different sector stays at its recorded time.
4. Use **3D walk** for a first-person exterior view. Drag to look. Hold the touch controls or use WASD and arrow keys. Movement in learning mode advances ten incident seconds per ten metres. In live mode the clock runs independently. Use **Sectors** to return. On vegetation maps you can see smoke and flames across sector boundaries. Crews still work in their assigned sector. The scene map is schematic.
5. Select a crew or **Order**, enter the assignment and check the fields before sending. For suppression choose the branch, flow setting, pattern and hose length. **Crews** shows actual modelled flow and branch pressure. **Pump & water** adjusts the common pump setting. Teams continue discharging until relieved, withdrawn, reassigned or out of water.
6. Use **Radio**, **Command** and **Close** to manage the incident. Mistakes can play out. The simulator allows handover with gaps. Some physical or crew constraints can prevent an assignment. On hard difficulty an at-risk deployed search team can encounter a Mayday.
7. In **Hot debrief** scrub the time series and review the information available when decisions were made. **Replay same fire** or return to any recorded decision. Finish the second run to overlay aligned graphs of heat release, flow, remaining water, extent and temperature or intensity. Under **Revisions & assessment** switch checklists to review recorded evidence. Save a text debrief including the water and fire history.

### What is included

| Exercise | Maps | Presets |
| --- | --- | --- |
| Residential | Bungalow and cottage with different geometry, room connections to the hall and thermal properties | Kitchen, bedroom, lounge and a demanding search scenario |
| Vegetation | Hillside and flat paddock with different track locations | Roadside grass, scrub and dry vegetation with limited supply |

The two new simulators store progress separately. The [previous residential exercise](dist/v2.html) retains its original engine and browser saves. The five original eleven-stage drills are still available on the home page. These drills include medical, hazardous materials and crash exercises. They remain decision drills.

### Privacy and limitations

The exercises retain up to 30 debriefs per simulator per browser, subject to local storage limits. Clearing site data removes them. Notes are local, so use fictional names and details. Speech recognition is optional. The browser may process audio through its provider. First Due stores no audio. Only confirmed fields drive simulation. Free-text content and spoken reasoning need human review.

**For practice only.** The fire, water, terrain, equipment, staffing and timing models are illustrative and have no operational validation or FENZ endorsement. Never derive real equipment settings, entry decisions, tenability or collapse predictions from them. Use current FENZ procedures, local instructions and qualified instructors. See [model assumptions, workflow maintenance and replay compatibility](documentation/architecture.md).

## Verify changes

Run with Node.js 18 or newer.

```sh
node design/test.cjs
node design/test-house.cjs
node design/test-v3.mjs
node design/test-vegetation-views.mjs
node design/test-locations.mjs
```

These check software behaviour. The original house suite covers 288 parameter combinations, concurrent jobs, water delays, rescue, a Mayday, replay and final checks. The module suite adds 324 hydraulic networks, 80 seeded incidents, all preset and site pairings, immutable rendering, workflow changes, equipment and fire response. The vegetation tests check all four viewpoints on both maps, camera turns, smoke over the track, saved observations and crew targeting. The location tests cover the bay, cab, first view, clock boundaries and replay in 80 combinations and all five drills. The original drill suite checks stages, retries and audio assets. The optional design scripts rebuild the original art and narration using sharp and FFmpeg with Flite. They overwrite generated assets.
