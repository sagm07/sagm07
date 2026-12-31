<a href="https://sagm07.github.io/sagm07/"><img src="assets/hero.svg" width="100%" alt="Sagarika Mishra: AI agents, computer vision, distributed systems. Sage, a sparkling cat drawn in glowing dots, sits beside the name."></a>

Hi, I'm **Sagarika Mishra**. I build distributed systems, machine learning tools and computer vision, mostly in Python, Java and TypeScript.

I like working close to the fundamentals. I built a message broker to understand leader election, and a 3D reconstruction pipeline to understand camera geometry. In AI, I care most about whether you can check the answer, so my model auditor calculates every metric in code before an LLM sees it.

## My universe

Every box opens its repository. **[See them in orbit](https://sagm07.github.io/sagm07/)**

<a href="https://github.com/sagm07/StreamForge"><img src="assets/streamforge.gif" width="410" alt="StreamForge, distributed systems. Event streaming built from scratch in Java 21, with replication and leader failover. 258 tests passing."></a>
<a href="https://github.com/sagm07/bloop"><img src="assets/bloop.gif" width="410" alt="Bloop, ai agents. An AI agent that finds where a model fails, and why. Metrics come from code, never the LLM."></a>
<a href="https://github.com/sagm07/NeuralSceneReconstruction"><img src="assets/reconstruction.gif" width="410" alt="NeuralSceneReconstruction, computer vision. Turns a moving webcam into a live 3D point cloud. Up to 2,000 features tracked per frame."></a>
<a href="https://github.com/sagm07/SolarOS"><img src="assets/solaros.gif" width="410" alt="SolarOS, machine learning. Decides when cleaning a solar farm is worth it, from NASA weather data. XGBoost, Monte Carlo and dynamic programming."></a>
<a href="https://github.com/sagm07/marinecommand"><img src="assets/marine.gif" width="410" alt="Marine Command, real-time systems. Live vessel tracking, with geofence rules inside PostGIS. Saves every alert before sending it."></a>
<a href="https://github.com/sagm07/4thrv.ai"><img src="assets/4thrv.gif" width="410" alt="4thrv.ai, llm apps. A study companion that adapts when practice turns into stress. Checks its own replies for quality."></a>

## How I design systems

Each link opens the lines of code that apply the principle.

| Principle | In practice | See it in |
| :-- | :-- | :-- |
| **Consistency first** | If the brokers lose their majority, writes are refused rather than risk two leaders. | [StreamForge](https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/broker/src/main/java/com/streamforge/broker/handler/RequestDispatcher.java#L70-L75) |
| **Replication** | Consumers only see messages that every in-sync replica already has. | [StreamForge](https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/broker/src/main/java/com/streamforge/broker/replication/ReplicaManager.java#L25-L42) |
| **Fault tolerance** | When a leader dies, an in-sync replica takes over. A test kills one to prove it. | [StreamForge](https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/broker/src/test/java/com/streamforge/broker/validation/ThreeBrokerValidationTest.java#L270) |
| **Data integrity** | Every record carries a checksum, so corruption is caught when it is read. | [StreamForge](https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/common/src/main/java/com/streamforge/common/record/RecordCodec.java#L79-L91) |
| **Bounded input** | A message over 1 MB is rejected from its header, before the body is processed. | [StreamForge](https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/network/src/main/java/com/streamforge/network/codec/FrameCodec.java#L30-L33) |
| **Partitioning** | Vessel history is split by month, so time-based queries can skip old data. | [Marine Command](https://github.com/sagm07/marinecommand/blob/bf3d91a1f08bd65a72fd08b7f2701054f7ec1b43/backend/migrations/002_phase4_7.sql#L50) |
| **Durable events** | Alerts are saved before they are sent. After an outage, missed ones are replayed. | [Marine Command](https://github.com/sagm07/marinecommand/blob/bf3d91a1f08bd65a72fd08b7f2701054f7ec1b43/backend/app.py#L141-L149) |
| **Least privilege** | The app's database role can add readings, but it can't alter an alert. | [Marine Command](https://github.com/sagm07/marinecommand/blob/bf3d91a1f08bd65a72fd08b7f2701054f7ec1b43/backend/migrations/002_phase4_7.sql#L205) |

Prefer algorithms? Read the [SolarOS schedule optimizer](https://github.com/sagm07/SolarOS/blob/main/ml/optimization_engine.py), the [camera pose estimator](https://github.com/sagm07/NeuralSceneReconstruction/blob/main/vision/pose.py) or [world.js](docs/world.js), the 3D engine that draws the art on this page.

## Further out

| Project | What it is |
| :-- | :-- |
| [kornia-rs](https://github.com/sagm07/kornia-rs/tree/feat/smol-vlm2-onnx-example/examples/smol_vlm2_onnx) | SmolVLM2's vision encoder on ONNX Runtime, in Rust. On my fork. |
| [reddit-agent](https://github.com/sagm07/reddit-agent) | A local model shortlists leads. A person reviews and sends every reply. |
| [scrapedcasestudy](https://github.com/sagm07/scrapedcasestudy) | 350 marketing case studies, each kept with its sources. |
| [FAIObservation](https://github.com/sagm07/FAIObservation) | AI fundamentals, from graph search to clustering. |
| [KickLoad](https://github.com/sagm07/kickload_dashboard) | A Flutter app for load test results. Team project. |
| [MindBridge](https://github.com/sagm07/MindBridge) | A student wellbeing platform. Team project. |
| [UrjaBandhu](https://github.com/sagm07/UrjaBandhu) | Helps people understand electricity bills. Team project. |

## Toolbox

```text
 languages   Python  Java  TypeScript  JavaScript  SQL
 systems     Java NIO  PostgreSQL  PostGIS  FastAPI  Docker
 ml          XGBoost  scikit-learn  LangChain  Ollama
 vision      OpenCV  Open3D  ONNX Runtime
 frontend    Next.js  React  Tailwind CSS
```
