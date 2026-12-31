<a href="https://sagm07.github.io/sagm07/"><img src="assets/hero.svg" width="100%" alt="Sagarika Mishra: AI agents, computer vision, distributed systems. Sage, a sparkling cat drawn in glowing dots, sits beside the name."></a>

<samp>Hi, I'm <b>Sagarika Mishra</b>. I build distributed systems, machine learning tools and computer vision, mostly in Python, Java and TypeScript.</samp>

<samp>I like working close to the fundamentals. I built a message broker to understand leader election, and a 3D reconstruction pipeline to understand camera geometry. In AI, I care most about whether you can check the answer, so my model auditor calculates every metric in code before an LLM sees it.</samp>

<h2><img src="assets/h-universe.svg" width="100%" alt="My universe"></h2>

<samp>Every box opens its repository. <b><a href="https://sagm07.github.io/sagm07/">See them in orbit</a></b></samp>

<!-- build:main -->
<a href="https://github.com/sagm07/StreamForge"><img src="assets/streamforge.gif" width="410" alt="StreamForge, distributed systems. Event streaming built from scratch in Java 21, with replication and leader failover. 258 tests passing."></a>
<a href="https://github.com/sagm07/bloop"><img src="assets/bloop.gif" width="410" alt="Bloop, ai agents. An AI agent that finds where a model fails, and why. Metrics come from code, never the LLM."></a>
<a href="https://github.com/sagm07/NeuralSceneReconstruction"><img src="assets/reconstruction.gif" width="410" alt="NeuralScene Reconstruction, computer vision. Turns a moving webcam into a live 3D point cloud. Up to 2,000 features tracked per frame."></a>
<a href="https://github.com/sagm07/SolarOS"><img src="assets/solaros.gif" width="410" alt="SolarOS, machine learning. Decides when cleaning a solar farm is worth it, from NASA weather data. XGBoost, Monte Carlo and dynamic programming."></a>
<a href="https://github.com/sagm07/marinecommand"><img src="assets/marine.gif" width="410" alt="Marine Command, real-time systems. Live vessel tracking, with geofence rules inside PostGIS. Saves every alert before sending it."></a>
<a href="https://github.com/sagm07/4thrv.ai"><img src="assets/4thrv.gif" width="410" alt="4thrv.ai, llm apps. A study companion that adapts when practice turns into stress. Checks its own replies for quality."></a>
<!-- /build -->

<!-- build:built -->
<h2><img src="assets/h-built.svg" width="100%" alt="How I built it"></h2>

<samp>This universe is a small system too. I review it against the six pillars of the <a href="https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html">AWS Well-Architected Framework</a>. It's my own review, not a certification.</samp>

```text
 projects.json --> build.py --> checks --> CDN --> you
```

| <samp>Pillar</samp> | <samp>In this universe</samp> |
| :-- | :-- |
| <samp><b><a href="https://github.com/sagm07/sagm07/blob/main/.github/workflows/release.yml">Operational excellence</a></b></samp> | <samp>Every change must pass automated checks before it goes live.</samp> |
| <samp><b><a href="https://github.com/sagm07/sagm07/blob/main/docs/index.html">Security</a></b></samp> | <samp>No trackers, logins or outside scripts. A content policy makes the browser block them.</samp> |
| <samp><b><a href="https://github.com/sagm07/sagm07/blob/main/scripts/check_page.js">Reliability</a></b></samp> | <samp>Static files, with no server to crash. If the animation fails, every link still works.</samp> |
| <samp><b><a href="https://github.com/sagm07/sagm07/blob/main/docs/worker.js">Performance efficiency</a></b></samp> | <samp>The animation runs off the main thread, and slow devices draw fewer dots.</samp> |
| <samp><b><a href="https://github.com/sagm07/sagm07/blob/main/scripts/build.py">Cost optimization</a></b></samp> | <samp>No servers, databases or paid services, so it costs nothing to run.</samp> |
| <samp><b><a href="https://github.com/sagm07/sagm07/blob/main/docs/world.js">Sustainability</a></b></samp> | <samp>Drawing pauses in a hidden tab, and stays still if you prefer less motion.</samp> |
<!-- /build -->

<h2><img src="assets/h-design.svg" width="100%" alt="How I design systems"></h2>

<samp>Each link opens the lines of code that apply the principle.</samp>

<!-- build:principles -->
| <samp>Principle</samp> | <samp>In practice</samp> | <samp>See it in</samp> |
| :-- | :-- | :-- |
| <samp><b>Consistency first</b></samp> | <samp>If the brokers lose their majority, writes are refused rather than risk two leaders.</samp> | <samp><a href="https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/broker/src/main/java/com/streamforge/broker/handler/RequestDispatcher.java#L70-L75">StreamForge</a></samp> |
| <samp><b>Replication</b></samp> | <samp>Consumers only see messages that every in-sync replica already has.</samp> | <samp><a href="https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/broker/src/main/java/com/streamforge/broker/replication/ReplicaManager.java#L25-L42">StreamForge</a></samp> |
| <samp><b>Fault tolerance</b></samp> | <samp>When a leader dies, an in-sync replica takes over. A test kills one to prove it.</samp> | <samp><a href="https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/broker/src/test/java/com/streamforge/broker/validation/ThreeBrokerValidationTest.java#L270">StreamForge</a></samp> |
| <samp><b>Data integrity</b></samp> | <samp>Every record carries a checksum, so corruption is caught when it is read.</samp> | <samp><a href="https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/common/src/main/java/com/streamforge/common/record/RecordCodec.java#L79-L91">StreamForge</a></samp> |
| <samp><b>Bounded input</b></samp> | <samp>A message over 1 MB is rejected from its header, before the body is processed.</samp> | <samp><a href="https://github.com/sagm07/StreamForge/blob/16642d36e741809abf6b289d7dafc1a747910d47/network/src/main/java/com/streamforge/network/codec/FrameCodec.java#L30-L33">StreamForge</a></samp> |
| <samp><b>Partitioning</b></samp> | <samp>Vessel history is split by month, so time-based queries can skip old data.</samp> | <samp><a href="https://github.com/sagm07/marinecommand/blob/bf3d91a1f08bd65a72fd08b7f2701054f7ec1b43/backend/migrations/002_phase4_7.sql#L50">Marine Command</a></samp> |
| <samp><b>Durable events</b></samp> | <samp>Alerts are saved before they are sent. After an outage, missed ones are replayed.</samp> | <samp><a href="https://github.com/sagm07/marinecommand/blob/bf3d91a1f08bd65a72fd08b7f2701054f7ec1b43/backend/app.py#L141-L149">Marine Command</a></samp> |
| <samp><b>Least privilege</b></samp> | <samp>The app's database role can add readings, but it can't alter an alert.</samp> | <samp><a href="https://github.com/sagm07/marinecommand/blob/bf3d91a1f08bd65a72fd08b7f2701054f7ec1b43/backend/migrations/002_phase4_7.sql#L205">Marine Command</a></samp> |
<!-- /build -->

<samp>Prefer algorithms? Read the <a href="https://github.com/sagm07/SolarOS/blob/main/ml/optimization_engine.py">SolarOS schedule optimizer</a>, the <a href="https://github.com/sagm07/NeuralSceneReconstruction/blob/main/vision/pose.py">camera pose estimator</a> or <a href="docs/world.js">world.js</a>, the 3D engine that draws the art on this page.</samp>

<h2><img src="assets/h-further.svg" width="100%" alt="Further out"></h2>

<!-- build:rest -->
| <samp>Project</samp> | <samp>What it is</samp> |
| :-- | :-- |
| <samp><a href="https://github.com/sagm07/kornia-rs/tree/feat/smol-vlm2-onnx-example/examples/smol_vlm2_onnx">kornia-rs</a></samp> | <samp>SmolVLM2's vision encoder on ONNX Runtime, in Rust. On my fork.</samp> |
| <samp><a href="https://github.com/sagm07/reddit-agent">reddit-agent</a></samp> | <samp>A local model shortlists leads. A person reviews and sends every reply.</samp> |
| <samp><a href="https://github.com/sagm07/scrapedcasestudy">scrapedcasestudy</a></samp> | <samp>350 marketing case studies, each kept with its sources.</samp> |
| <samp><a href="https://github.com/sagm07/FAIObservation">FAIObservation</a></samp> | <samp>AI fundamentals, from graph search to clustering.</samp> |
| <samp><a href="https://github.com/sagm07/kickload_dashboard">KickLoad</a></samp> | <samp>A Flutter app for load test results. Team project.</samp> |
| <samp><a href="https://github.com/sagm07/MindBridge">MindBridge</a></samp> | <samp>A student wellbeing platform. Team project.</samp> |
| <samp><a href="https://github.com/sagm07/UrjaBandhu">UrjaBandhu</a></samp> | <samp>Helps people understand electricity bills. Team project.</samp> |
<!-- /build -->

<h2><img src="assets/h-toolbox.svg" width="100%" alt="Toolbox"></h2>

```text
 languages   Python  Java  TypeScript  JavaScript  SQL
 systems     Java NIO  PostgreSQL  PostGIS  FastAPI  Docker
 ml          XGBoost  scikit-learn  LangChain  Ollama
 vision      OpenCV  Open3D  ONNX Runtime
 frontend    Next.js  React  Tailwind CSS
```
