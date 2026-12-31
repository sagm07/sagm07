<a href="https://sagm07.github.io/sagm07/"><img src="assets/hero.svg" width="100%" alt="Sagarika Mishra: AI agents, computer vision, distributed systems. Sage, a sparkling cat drawn in glowing dots, sits beside the name."></a>

Hi, I'm **Sagarika Mishra**. I build AI agents, computer vision pipelines and the backend systems that software like that depends on, mostly in Python, Java and TypeScript.

What interests me most in AI is everything around the model: which numbers it was given, what it does when it is unsure, and whether you can check its answer. That's why Bloop, my model auditor, calculates every metric in code before an LLM sees it.

## Step inside the network

<a href="https://sagm07.github.io/sagm07/"><img src="assets/tour.gif" width="100%" alt="Sage the dotted cat walks through a glowing neural network, from the StreamForge exhibit to Bloop and then NeuralSceneReconstruction."></a>

This is Sage. She lives inside a 3D neural network made of dots, and she'll walk you through my projects. Ask her a question and she'll show you which of your words she weighed most, then take you to the right project.

**[Follow Sage](https://sagm07.github.io/sagm07/)**, on a phone or a computer.

## Start here

Prefer to read? This is the map. Every name is a link. If you only have five minutes, open **[StreamForge](https://github.com/sagm07/StreamForge)**.

<pre>
~/sagm07
|
+-- agents/
|   +-- <a href="#bloop">bloop</a>             finds where an ML model fails
|   +-- <a href="#4thrvai">4thrv.ai</a>          study companion that reads the mood
|   +-- <a href="https://github.com/sagm07/reddit-agent">reddit-agent</a>      local model that shortlists leads
|
+-- vision/
|   +-- <a href="#neuralscenereconstruction">NeuralScene...</a>    webcam in, 3D point cloud out
|   +-- <a href="https://github.com/sagm07/kornia-rs/tree/feat/smol-vlm2-onnx-example/examples/smol_vlm2_onnx">kornia-rs</a>         SmolVLM2 on ONNX Runtime, in Rust
|
+-- systems/
|   +-- <a href="#streamforge">StreamForge</a>       event streaming, from scratch
|   +-- <a href="#marine-command">marinecommand</a>     live vessel tracking and geofences
|
+-- decisions/
    +-- <a href="#solaros">SolarOS</a>           when to clean a solar farm
    +-- <a href="https://github.com/sagm07/scrapedcasestudy">scrapedcasestudy</a>  350 sourced marketing case studies
</pre>

## The tour

### StreamForge

<a href="https://sagm07.github.io/sagm07/#streamforge"><img src="assets/streamforge.gif" width="100%" alt="Three stacked brokers pass messages. The leader goes dark and another one takes over."></a>

**A distributed event streaming platform in Java 21, with no runtime dependencies.**

```text
 producer --> [ broker 1 : leader ] --> consumer group
                 |            |
              replicate    replicate
                 v            v
           [ broker 2 ]  [ broker 3 ]

 leader dies --> majority vote --> new epoch --> writes resume
```

It implements log storage, a TCP protocol, leader election, replication and consumer groups from first principles, to explore how they fit together. All 258 tests pass, including one that kills the leader and checks that a new one takes over.

`Java 21` `NIO` `JUnit 5` `Docker` · Read first: [ReplicaManager.java](https://github.com/sagm07/StreamForge/blob/main/broker/src/main/java/com/streamforge/broker/replication/ReplicaManager.java), then [what it does and doesn't guarantee](https://github.com/sagm07/StreamForge/blob/main/docs/05-guarantees.md)

### Bloop

<a href="https://sagm07.github.io/sagm07/#bloop"><img src="assets/bloop.gif" width="100%" alt="Four towers form a confusion matrix, with the largest error lit in pink under a magnifying glass."></a>

**An agent that audits a model's predictions and explains where they go wrong.**

```text
 predictions.csv --> metrics in code --> weak segments
                                               |
               ranked fixes <-- root causes <--+
```

A single accuracy score hides which cases a model gets wrong. Bloop calculates precision, recall and F1 for each class in plain JavaScript, then gives the LLM those numbers to reason about, so it never has to estimate them.

`Node.js` `Groq` `Llama 3.3` `gitagent` · Read first: [metrics.mjs](https://github.com/sagm07/bloop/blob/main/metrics.mjs), then [RULES.md](https://github.com/sagm07/bloop/blob/main/RULES.md)

### NeuralSceneReconstruction

<a href="https://sagm07.github.io/sagm07/#neuralscenereconstruction"><img src="assets/reconstruction.gif" width="100%" alt="A small camera circles a house and a tree, filling them in as a point cloud."></a>

**A visual SLAM pipeline that turns a moving webcam into a 3D point cloud.**

```text
 frame --> ORB features --> match --> camera pose --> triangulate
                                                           |
                            live viewer <-- point cloud <--+
```

It compares consecutive frames, works out how the camera moved and places the matching points in space. Each stage is a small module you can read by itself.

`Python` `OpenCV` `Open3D` · Read first: [main.py](https://github.com/sagm07/NeuralSceneReconstruction/blob/main/main.py)

### SolarOS

<a href="https://sagm07.github.io/sagm07/#solaros"><img src="assets/solaros.gif" width="100%" alt="Dust builds up on a solar panel and is then wiped clean."></a>

**Decides when cleaning a solar farm is worth the water, money and carbon.**

```text
 NASA weather --> panel physics --> XGBoost correction --> uncertainty
                                                                |
                         clean on this day, or wait for rain <--+
```

Dust costs energy, but cleaning costs water. SolarOS models the loss from satellite weather data, searches for the best schedule, and holds off when rain could do the job for free.

`Python` `FastAPI` `XGBoost` `Next.js` · Read first: [optimization_engine.py](https://github.com/sagm07/SolarOS/blob/main/ml/optimization_engine.py)

### Marine Command

<a href="https://sagm07.github.io/sagm07/#marine-command"><img src="assets/marine.gif" width="100%" alt="A ship drifts across the edge of its safe zone and an alarm lights up."></a>

**Live vessel tracking that raises an alert when a ship leaves its safe zone.**

```text
 GPS report --> PostGIS rules --> stored alert --> NOTIFY
                                                      |
                live map <-- WebSocket <-- FastAPI <--+
```

GPS is noisy, so one stray reading shouldn't set off an alarm. The database allows a 25 m margin and waits for three readings in a row. Alerts are saved before they are sent, so a dashboard that reconnects can catch up.

`PostGIS` `FastAPI` `Next.js` `Leaflet` · Read first: [the alert rules in SQL](https://github.com/sagm07/marinecommand/blob/main/backend/migrations/002_phase4_7.sql)

### 4thrv.ai

<a href="https://sagm07.github.io/sagm07/#4thrv-ai"><img src="assets/4thrv.gif" width="100%" alt="A small computer switches between a lesson and a heart."></a>

**A pixel-art study companion for India's CAT exam.**

```text
 message --> intent --> drift check --> teach | drill | coach | support
                                                       |
                                reply <-- retrieval <--+
```

It watches how a conversation shifts. If someone moves from practice questions to stress, it stops teaching and starts supporting. A second pass scores each reply for being too generic or ignoring the question.

`FastAPI` `LangChain` `Supabase` `Next.js` · Read first: [drift_engine.py](https://github.com/sagm07/4thrv.ai/blob/main/backend/agent/drift_engine.py)

## Also on the shelf

<details>
<summary><b>More of my work</b></summary>
<br>

| Project | What it is |
| :-- | :-- |
| [reddit-agent](https://github.com/sagm07/reddit-agent) | Finds people asking about affiliate programs and drafts a reply for a person to edit. Runs on a local model and never posts. |
| [scrapedcasestudy](https://github.com/sagm07/scrapedcasestudy) | 350 Reddit marketing case studies, each kept with its sources and confidence notes. |
| [kornia-rs, on my fork](https://github.com/sagm07/kornia-rs/tree/feat/smol-vlm2-onnx-example/examples/smol_vlm2_onnx) | An example that runs the SmolVLM2 vision encoder through ONNX Runtime in Rust. |
| [FAIObservation](https://github.com/sagm07/FAIObservation) | AI fundamentals in one notebook: search, game trees, SVMs, clustering and text classification. |
| [Calculator](https://github.com/sagm07/Calculator) | My first repository. |

</details>

<details>
<summary><b>Team projects and prototypes</b></summary>
<br>

| Project | What it is |
| :-- | :-- |
| [KickLoad dashboard](https://github.com/sagm07/kickload_dashboard) | A Flutter app for viewing load test results. |
| [MindBridge](https://github.com/sagm07/MindBridge) | A student wellbeing platform with mood check-ins and peer support. |
| [UrjaBandhu](https://github.com/sagm07/UrjaBandhu) | A web app for understanding and lowering electricity bills. |
| [Growth garden](https://github.com/sagm07/mindbridge-growth-garden) and [breathing](https://github.com/sagm07/mindbridebreathing) | Two small interface prototypes for MindBridge. |

</details>

## Toolbox

```text
 languages   Python  Java  TypeScript  JavaScript  SQL
 ai          LangChain  Groq  XGBoost  scikit-learn  Ollama
 vision      OpenCV  Open3D  ONNX Runtime
 backend     FastAPI  PostgreSQL  PostGIS  Supabase  Docker
 frontend    Next.js  React  Tailwind CSS
```

<sub>Everything that glows here is drawn by <a href="docs/world.js">world.js</a>, a small 3D engine with no libraries. Sage runs entirely in your browser.</sub>
