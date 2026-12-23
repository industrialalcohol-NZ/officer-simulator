# officer-simulator

**First Due** is a private practice simulator for New Zealand station officers. Run the residential house fire as an evolving incident, or use the five original 11-stage drills for a structure fire, a vehicle crash, a vegetation fire, a hazardous materials spill or a medical call.

## Run the simulator

The complete static app is in `dist/`. No build or package installation is needed to play. With Python 3 installed, run this command from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local simulator](http://127.0.0.1:8000/) in your browser. Use Ctrl+C to stop the server.

## Residential fire

Select **Residential fire simulator** from the home page or open [the exercise](dist/house.html) through the local server. The home page links to the five original drills too.

1. Select **Receive turnout** to use the current setup. Choose **Customise** to edit or lock conditions, then **Randomise unlocked** to vary the others. **Surprise me** overrides the locks for one blind run, keeping the selected clock and mentor settings.
2. Brief the crew, make mobile and give the driver a position. Use **Radio** to send your arrival and further situation reports. Choose **Command** to brief a plan, reassess and check personnel.
3. Select a sector and either walk to a viewpoint or assign a check. A radio report can update a sector without revealing a new picture. The map shows the most recent source, access markers, crew assignments and pump position. It is a schematic of a fictional site.
4. Choose **Order** or tap a specific crew. Try saying or typing “First crew, check Sector 3 from a safe position outside and report changes.” Review the fields, edit any of them and confirm. Only confirmed fields reach the simulation. A new order can replace a task in progress.
5. In **Learning**, movement, orders and waits advance the incident. Use the time controls to see work develop. On scene you can switch to a continuous clock or pause it. The clock pauses when you leave the tab. Resuming a saved exercise starts in action time.
6. **Close** contains make-safe assignments, handover and readiness checks. You can finish with gaps. At the debrief, inspect the time slider, select a recorded decision to replay or run the same fire again. Save a habit for your next session.

Mentor is optional. Its prompts use structured actions and information available at the time. Review free text and spoken reasoning yourself. On supported browsers, speech recognition is optional and may send audio to the browser vendor’s service. The simulator stores no audio. All tasks can be issued with touch controls. The residential exercise keeps a separate local save and up to 30 debriefs in this browser, including any notes you enter.

### Scope and validation

The exercise has a fixed four-room layout with a central hall. Simulated time steps are ten seconds. Fuel, burning, heat, smoke transfer, openings, weather, damage, delays and applied water affect the resulting scene. Each façade corresponds to two rooms. Fire can spread via the hall or extended exposure between rooms. Difficulty alters scenario interruptions. A Mayday requires a deployed search team and adverse conditions. Time, capacity and behaviour are illustrative. BA support, emergency response, isolation and residual heat checks are compressed into officer-level tasks.

This is a qualitative training model. It has no engineering calibration or operational endorsement. It cannot predict actual fire growth rates, victim survivability or collapse times. Before formal assessment, obtain qualified instructor review and compare selected cases with relevant full-scale experiments. The automated checks cover software behaviour.

## Original stage drills

1. Choose a scenario or select **Random turnout**.
2. Use **Guided** for prompts or **Free recall** to say your decision aloud before seeing the options.
3. Listen to updates, request reports and explain your plan. Changes to resource timing affect what you can assign.
4. In the hot debrief, review missed points and rehearse one stage again. Select **New variation** for a different change in conditions.

In these five original drills, spoken responses are self-assessed and the microphone is unused. It stores progress and up to 30 debriefs in the current browser. Use **Save debrief** to keep a text copy. Browser data is separate for each site address.

## Maintain the exercise

| Path | Purpose |
| --- | --- |
| `dist/house.html`, `dist/house.css`, `dist/house.js` | Residential exercise, command controls, speech interaction, local saves and replay |
| `dist/house-model.js` | Deterministic house model, orders, resource timing, mentor checks and event history |
| `dist/house-art.js`, `dist/art/elevations.webp` | Four illustrated elevations, animated fire and smoke, and scene map |
| `dist/incidents.js` | Scenario facts, decision options, complications, feedback and references |
| `dist/engine.js` | Stage logic, simulated times, radio choices and risk reassessment |
| `dist/app.js` | User interface, narration, progress and debriefs |
| `dist/index.html`, `dist/style.css`, `dist/icons.js`, `dist/mark.svg` | Page, styling and icons |
| `dist/art/`, `dist/sound/`, `dist/type/` | Illustrations, fallback speech clips and DM Sans with its licence |
| `design/` | Test suite and optional asset generation scripts |

Run the scenario checks with Node.js 18 or newer from the repository root.

```sh
node design/test.cjs
node design/test-house.cjs
```

The checks exercise both resource choices, both condition changes, retries, individual stages and the presence of the audio files. The new suite also checks 288 combinations of room, door, window, wind and fuel settings, all four elevations, task progress, delayed supply, Mayday response, different mentor settings and exact replay.

To rebuild the original drill illustrations, install the Node package `sharp` and run `node design/landscapes.cjs`. To refresh the audio after changing the scripts, run `node design/narration.cjs` with FFmpeg built with the Flite filter, the SLT voice and libmp3lame. These commands overwrite the corresponding generated assets.

## Training scope

This independent simulator uses fictional incidents. It has no connection to dispatch or live incidents. Use current FENZ procedures, local instructions and qualified training for operations. The **Training sources** panel lists the references. Keep real incident details and personal information out of practice notes.
