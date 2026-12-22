# officer-simulator

**First Due** is a private practice simulator for New Zealand station officers. Work through a structure fire, a vehicle crash, a vegetation fire, a hazardous materials spill or a medical call. Each exercise has 11 stages, from turnout to handover and crew readiness.

## Run the simulator

The complete static app is in `dist/`. No build or package installation is needed to play. With Python 3 installed, run this command from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local simulator](http://127.0.0.1:8000/) in your browser. Use Ctrl+C to stop the server.

## Practise

1. Choose a scenario or select **Random turnout**.
2. Use **Guided** for prompts or **Free recall** to say your decision aloud before seeing the options.
3. Listen to updates, request reports and explain your plan. Changes to resource timing affect what you can assign.
4. In the hot debrief, review missed points and rehearse one stage again. Select **New variation** for a different change in conditions.

Spoken responses are self-assessed. The app does not record a microphone. It stores progress and up to 30 debriefs in the current browser. Use **Save debrief** to keep a text copy. Browser data is separate for each site address.

## Maintain the exercise

| Path | Purpose |
| --- | --- |
| `dist/incidents.js` | Scenario facts, decision options, complications, feedback and references |
| `dist/engine.js` | Stage logic, simulated times, radio choices and risk reassessment |
| `dist/app.js` | User interface, narration, progress and debriefs |
| `dist/index.html`, `dist/style.css`, `dist/icons.js`, `dist/mark.svg` | Page, styling and icons |
| `dist/art/`, `dist/sound/`, `dist/type/` | Illustrations, fallback speech clips and DM Sans with its licence |
| `design/` | Test suite and optional asset generation scripts |

Run the scenario checks with Node.js 18 or newer from the repository root.

```sh
node design/test.cjs
```

The checks exercise both resource choices, both condition changes, retries, individual stages and the presence of the audio files. They test the software only.

To rebuild the illustrations, install the Node package `sharp` and run `node design/landscapes.cjs`. To refresh the audio after changing the scripts, run `node design/narration.cjs` with FFmpeg built with the Flite filter, the SLT voice and libmp3lame. These commands overwrite the corresponding generated assets.

## Training scope

This independent simulator uses fictional incidents. It has no connection to dispatch or live incidents. Use current FENZ procedures, local instructions and qualified training for operations. The **Training sources** panel lists the references. Keep real incident details and personal information out of practice notes.
