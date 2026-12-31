// What Sage knows, and how questions are matched to it.
// Everything runs in the browser: no model, no API key, nothing sent anywhere.
// Answers are written from the repositories, so Sage can only say what is here.
(function (root) {
  const GH = "https://github.com/sagm07/";
  const P = (id, name, aliases, tech, facts, say) => ({ id, name, aliases, tech, facts, say });

  const stops = [
    {
      title: "Welcome", links: [["GitHub profile", GH.slice(0, -1)]],
      say: "Hello! I'm Sage, and we're inside a neural network. This world is made of Sagarika Mishra's projects: AI agents, computer vision and distributed systems. Press Next to follow me, or ask me anything about them.",
      ask: ["Who is Sagarika?", "Which project should I see first?", "What uses Python?"], projects: [],
    },
    {
      title: "StreamForge", links: [["Open the repo", GH + "StreamForge"], ["Read first: ReplicaManager.java", GH + "StreamForge/blob/main/broker/src/main/java/com/streamforge/broker/replication/ReplicaManager.java"]],
      say: "Three message brokers, one leader. Watch closely: when the leader goes dark, the others vote in a new one and messages start flowing again. It's an event streaming platform in Java 21 with no runtime dependencies.",
      ask: ["How does failover work?", "What are its limits?", "Is it tested?"],
      projects: [P("streamforge", "StreamForge", ["stream forge", "streaming", "broker", "brokers", "kafka"], ["Java 21", "Java", "Java NIO", "TCP", "JUnit 5", "Gradle", "Docker"], {
        what: "StreamForge is a distributed event streaming platform in Java 21. Producers write messages to a three-broker cluster, and consumer groups read them back.",
        how: "Messages go to a partition's leader, which stores them in an append-only log. Followers pull copies. If heartbeats from the leader stop, a majority vote elects a new controller, the epoch goes up, and writes from the old leader are rejected.",
        run: "Clone it and run ./gradlew build with JDK 21. To start all three brokers, run docker compose up --build. The Docker setup hasn't been validated yet.",
        limits: "It's a learning project, not a production broker. Delivery is at least once, so duplicates are possible. Network partitions haven't been tested, and the Docker deployment hasn't been validated.",
        tests: "Yes. All 258 tests pass, including one that kills the leader and checks that a new one takes over.",
        why: "It was built to explore how streaming systems work inside: storage, replication, elections and failure recovery.",
      })],
    },
    {
      title: "Bloop", links: [["Open the repo", GH + "bloop"], ["Read first: metrics.mjs", GH + "bloop/blob/main/metrics.mjs"]],
      say: "These four towers are a confusion matrix. The tall one that isn't on the diagonal? That's where the model gets it wrong. Bloop is an AI agent that finds those weak spots and explains them.",
      ask: ["How does Bloop avoid made-up numbers?", "What are its limits?", "How do I run it?"],
      projects: [P("bloop", "Bloop", ["auditor", "ml auditor", "model auditor"], ["JavaScript", "Node.js", "Groq", "Llama 3.3", "LLM", "gitagent"], {
        what: "Bloop is an AI agent that audits a model's predictions. It finds the weak segments, works out likely causes and ranks the fixes.",
        how: "Code calculates precision, recall and F1 for each class from your CSV first. The language model only sees those finished numbers, so it doesn't have to estimate them. Then it reasons through segments, root causes and fixes.",
        run: "Run npm install, set GROQ_API_KEY, then node run.mjs examples/diabetic-retinopathy.csv. It needs Node.js 20 or newer.",
        limits: "Report export, drift detection and a deeper bias audit are on the roadmap, not built yet. The example datasets are small samples of 20 to 25 rows.",
        tests: "The repo has a validation workflow and small example datasets. I don't have a verified test count for it.",
        why: "A diabetic retinopathy model was stuck at 87% accuracy, and that single number hid which cases it was failing on.",
      })],
    },
    {
      title: "NeuralSceneReconstruction", links: [["Open the repo", GH + "NeuralSceneReconstruction"], ["Read first: main.py", GH + "NeuralSceneReconstruction/blob/main/main.py"]],
      say: "See the little camera circling? Every point it sees gets placed in space. This project does that with an ordinary webcam: it tracks features, works out how the camera moved and builds a 3D point cloud live.",
      ask: ["How does it find depth?", "Does it use NeRF?", "How do I run it?"],
      projects: [P("nsr", "NeuralSceneReconstruction", ["neural scene", "scene reconstruction", "slam", "point cloud", "nerf", "3d reconstruction", "webcam", "gaussian splatting"], ["Python", "OpenCV", "Open3D", "NumPy"], {
        what: "It's a visual SLAM pipeline that turns a moving webcam into a live 3D point cloud.",
        how: "It finds up to 2,000 ORB features per frame and matches them with the previous frame. From the matches it estimates the camera's movement, then triangulates each point to get its depth.",
        run: "Run pip install -r requirements.txt, then python main.py. You need a webcam. Move it slowly past something with texture.",
        limits: "One camera can't recover real-world scale, so distances are relative. There's no loop closure, and neural rendering such as NeRF or Gaussian splatting isn't implemented.",
        tests: "There are no automated tests in the repo yet.",
        why: "It explores the geometry behind 3D reconstruction, with each stage in its own small module.",
      })],
    },
    {
      title: "SolarOS", links: [["Open the repo", GH + "SolarOS"], ["Read first: optimization_engine.py", GH + "SolarOS/blob/main/ml/optimization_engine.py"]],
      say: "Dust is settling on that panel, and it's costing energy. But cleaning costs water and money. SolarOS works out which day is worth it, and waits if rain will do the job for free.",
      ask: ["How does it pick the day?", "Where does the data come from?", "What is it built with?"],
      projects: [P("solaros", "SolarOS", ["solar", "solar os", "panel", "panels", "nasa"], ["Python", "FastAPI", "XGBoost", "Pandas", "NumPy", "Next.js", "TypeScript", "Tailwind CSS"], {
        what: "SolarOS recommends when to clean a solar farm, weighing energy, cost, carbon and water.",
        how: "It pulls hourly sunlight and temperature data from NASA POWER and models how dirt reduces output. XGBoost corrects that estimate, Monte Carlo runs measure the uncertainty, and dynamic programming picks the cleaning days. It also holds off when rain is forecast.",
        run: "For the backend, install backend/requirements.txt and run uvicorn backend.main:app --reload. For the dashboard, run npm install and npm run dev inside web.",
        limits: "Its costs and prices are default assumptions, so a real farm would need its own figures.",
        tests: "It has verification scripts for the optimizer and the energy model, rather than a full test suite.",
        why: "Cleaning too rarely wastes sunlight, and cleaning too often wastes water.",
      })],
    },
    {
      title: "Marine Command", links: [["Open the repo", GH + "marinecommand"], ["Read first: the alert rules", GH + "marinecommand/blob/main/backend/migrations/002_phase4_7.sql"]],
      say: "That ring is the safe zone. When the ship drifts across it, the alarm goes up, but only after three readings in a row, because GPS is jumpy. The rules live inside the database itself.",
      ask: ["Why three readings?", "What happens if a dashboard disconnects?", "Can I use it on a real ship?"],
      projects: [P("marine", "Marine Command", ["marinecommand", "marine", "ship", "ships", "vessel", "boat", "geofence", "geofencing"], ["Python", "FastAPI", "PostgreSQL", "PostGIS", "SQL", "WebSocket", "Next.js", "React", "TypeScript", "Leaflet", "D3", "Docker"], {
        what: "Marine Command tracks vessels live and raises an alert when one leaves its safe zone.",
        how: "PostGIS checks each GPS report. It allows a 25 metre margin and waits for three readings in a row, so one bad reading won't raise an alarm. Alerts are saved before they're sent, so a dashboard that disconnects can catch up.",
        run: "Copy .env.example to .env, set both passwords, and run docker compose up --build -d. Then open localhost:3000.",
        limits: "It's a demonstration, not a certified safety system. It has no user login or permissions, so it shouldn't be used for real navigation.",
        tests: "It has Python unit tests, a PostGIS integration check and frontend checks that run on GitHub.",
        why: "It shows how far you can go by putting location rules in the database, next to the data.",
      })],
    },
    {
      title: "4thrv.ai", links: [["Open the repo", GH + "4thrv.ai"], ["Read first: drift_engine.py", GH + "4thrv.ai/blob/main/backend/agent/drift_engine.py"]],
      say: "This screen changes with your mood. 4thrv.ai is a pixel-art study companion for India's CAT exam. If you slip from practice questions into stress, it stops teaching and starts supporting.",
      ask: ["How does it notice stress?", "What is it built with?", "How do I run it?"],
      projects: [P("4thrv", "4thrv.ai", ["4thrv", "thrive", "forthrive", "cat exam", "study companion", "tutor", "pixel"], ["Python", "FastAPI", "LangChain", "Groq", "Supabase", "Hugging Face", "RAG", "LLM", "Next.js", "TypeScript", "Tailwind CSS"], {
        what: "4thrv.ai is a study companion for the CAT exam, with practice questions, planning, fitness tracking and a chat agent.",
        how: "Each message is labelled with an intent, such as explain, quiz or stress. A drift check looks at the last few and switches mode: teach, drill, coach or support. A second pass then scores the reply for being generic or missing the question.",
        run: "Start the frontend with npm install and npm run dev in pixel-app, and the backend with python api.py. You need a Groq API key.",
        limits: "It spots stress with simple rules, not a clinical tool. It isn't a substitute for real support.",
        tests: "There are backend tests for the agent, memory and drift logic. I don't have a verified pass count.",
        why: "The idea is that study tools don't have to feel sterile.",
      })],
    },
    {
      title: "Lead agent and case studies", links: [["reddit-agent", GH + "reddit-agent"], ["scrapedcasestudy", GH + "scrapedcasestudy"]],
      say: "A filing stack, with one good lead rising out of it. One project here finds people asking about affiliate programs. The other holds 350 marketing case studies, each kept with its sources.",
      ask: ["Does the lead agent post by itself?", "What is in the case studies?", "Which model does it use?"],
      projects: [
        P("leadagent", "reddit-agent", ["reddit agent", "lead agent", "leads", "lead", "affiliate"], ["Python", "Ollama", "Qwen 2.5", "LLM"], {
          what: "reddit-agent finds people asking about affiliate or referral programs and drafts a reply for a person to edit.",
          how: "It reads new posts and asks a small local model five yes-or-no questions about each. Code, not the model, decides what counts as a lead. It never posts, votes or messages anyone.",
          run: "On Windows, install Python and Ollama, pull qwen2.5:3b, then run check.bat and schedule.bat.",
          limits: "A small model makes mistakes, so every draft needs a person to check it. Commercial use of Reddit data also needs Reddit's written approval.",
          tests: "Yes. Its 14 tests pass. They check the code, not how good the model's judgement is.",
          why: "It saves reading hundreds of posts by hand, while keeping a person in charge of every reply.",
        }),
        P("casestudies", "scrapedcasestudy", ["case study", "case studies", "dataset", "marketing", "scraped"], ["JavaScript", "JSON"], {
          what: "It's a dataset of 350 Reddit marketing case studies, each with a named campaign, what was done and the reported result.",
          how: "Every record keeps its source links, conflicts and confidence notes. The original 350 were reviewed, and 88 weak or duplicate entries were replaced.",
          run: "Nothing to run. Open data/curated/v3.0/master.jsonl.",
          limits: "The results are what the sources reported. Being in the set doesn't prove that a campaign caused them.",
          tests: "Each record went through an audit, and the audit report is in the repo.",
          why: "It supports research into how products find customers on Reddit.",
        })],
    },
    {
      title: "Open source and foundations", links: [["kornia-rs branch", GH + "kornia-rs/tree/feat/smol-vlm2-onnx-example/examples/smol_vlm2_onnx"], ["FAIObservation", GH + "FAIObservation"], ["Calculator", GH + "Calculator"]],
      say: "An image goes in, and a grid of numbers comes out. That's what a vision encoder does. Here you'll find one running in Rust, a notebook of AI fundamentals, and the very first repo.",
      ask: ["What did she add to kornia-rs?", "What is in the AI notebook?", "What was the first repo?"],
      projects: [
        P("kornia", "kornia-rs example", ["kornia", "kornia-rs", "smolvlm", "smolvlm2", "onnx", "rust", "open source", "encoder"], ["Rust", "ONNX Runtime"], {
          what: "It's an example that runs the SmolVLM2 vision encoder through ONNX Runtime in Rust. It lives on a branch of Sagarika's kornia-rs fork.",
          how: "It resizes and normalises an image, reorders it for the encoder, runs the ONNX model and wraps the result in a kornia tensor.",
          run: "The example folder has a README with the steps for exporting the model.",
          limits: "It covers the vision encoder only. CUDA and TensorRT support are planned, not included.",
          tests: "I don't have test results for this one.",
          why: "Running the same ONNX graph as Python avoids the small numeric differences seen with the existing example.",
        }),
        P("fai", "FAIObservation", ["notebook", "fundamentals", "experiments", "foundations"], ["Python", "scikit-learn", "NumPy"], {
          what: "It's a notebook of AI fundamentals: graph search, hill climbing, game trees, SVMs, clustering and text classification.",
          how: "Each experiment is a short, separate piece of code, so you can read them in any order.",
          run: "Open the notebook in Jupyter or Google Colab.",
        }),
        P("calculator", "Calculator", ["first repo", "first repository", "first github"], [], {
          what: "Calculator was Sagarika's first GitHub repository. It only holds a short README, but everyone starts somewhere.",
        })],
    },
    {
      title: "Team projects", links: [["KickLoad", GH + "kickload_dashboard"], ["MindBridge", GH + "MindBridge"], ["UrjaBandhu", GH + "UrjaBandhu"]],
      say: "Last stop! Nobody builds everything alone. These came from working with other people: a load testing app, a student wellbeing platform and an electricity bill helper. Thanks for walking with me.",
      ask: ["What is MindBridge?", "What is UrjaBandhu?", "What is KickLoad?"],
      projects: [
        P("kickload", "KickLoad", ["kick load", "load test", "load testing", "flutter"], ["Flutter", "Dart"], { what: "KickLoad is a Flutter app for viewing load test results, with response time charts and error rates. It's a team project." }),
        P("mindbridge", "MindBridge", ["mind bridge", "wellbeing", "mental health", "growth garden", "breathing"], ["TypeScript", "Next.js", "Convex", "Clerk"], { what: "MindBridge is a student wellbeing platform with mood check-ins and peer support. It's a team project, with two smaller interface prototypes beside it." }),
        P("urja", "UrjaBandhu", ["urja", "electricity", "energy bill", "bill"], ["TypeScript", "Next.js", "Supabase", "Tesseract"], { what: "UrjaBandhu is a web app for understanding and lowering electricity bills. It's a team project and still in development." })],
    },
  ];

  const all = [];
  stops.forEach((s, i) => s.projects.forEach(p => all.push(Object.assign(p, { stop: i }))));

  const STOP = new Set("a an the is are was were be do does did it its this that of in on at to for and or with by from me my you your i we they she her he his can could would should will about tell show give explain please some any there here have has how what why who when where which project projects sagarika".split(" "));
  const norm = s => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9.+# ]+/g, " ").replace(/\.(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
  const stem = w => w.length > 4 ? w.replace(/(ings?|ed|es|s)$/, "") : w;
  const words = s => norm(s).split(" ").filter(w => w && !STOP.has(w)).map(stem);
  const has = (q, phrase) => (" " + q + " ").includes(" " + norm(phrase) + " ");

  const ASPECT = [
    ["tests", /\b(test|tests|tested|testing|verified|coverage)\b/],
    ["limits", /\b(limit|limits|limitation|limitations|weakness|weaknesses|missing|cant|cannot|production|flaws?|problems?|real ship|safe|nerf|splatting|roadmap)\b/],
    ["run", /\b(run|install|setup|set up|start it|try it|launch|use it myself|deploy)\b/],
    ["tech", /\b(tech|stack|built with|made with|language|languages|framework|libraries|tools|which model)\b/],
    ["why", /\bwhy (did|was|is it|build|make|made)|\b(motivation|inspired|inspiration|purpose)\b/],
    ["how", /\b(how|works?|architecture|algorithm|pick|choose|decide|avoid|data come|post|posts|why three|happens|disconnects?)\b/],
  ];

  const docs = [];
  all.forEach(p => Object.entries(p.facts).forEach(([k, text]) => docs.push({ p, k, text, w: words(p.name + " " + p.aliases.join(" ") + " " + text) })));
  const df = {};
  docs.forEach(d => new Set(d.w).forEach(w => df[w] = (df[w] || 0) + 1));

  function search(q, only) {
    const qs = [...new Set(words(q))];
    return docs.filter(d => !only || d.p === only).map(d => ({
      d, s: qs.reduce((s, w) => s + (d.w.includes(w) ? Math.log(1 + docs.length / df[w]) : 0), 0),
    })).sort((a, b) => b.s - a.s);
  }
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

  function answer(raw, here = 0) {
    const q = norm(raw);
    if (!q) return { text: "Type a question and I'll do my best.", stop: here };
    // Named projects, longest match first
    const named = all.map(p => ({ p, n: Math.max(0, ...[p.name, ...p.aliases].filter(a => has(q, a)).map(a => a.length)) }))
      .filter(x => x.n).sort((a, b) => (b.p.stop === here) - (a.p.stop === here) || b.n - a.n).map(x => x.p);

    if (!named.length) {
      if (/^(hi|hello|hey|yo|namaste)\b/.test(q)) return { text: "Hello! Ask me about any exhibit, or press Next to keep walking.", stop: here };
      if (/^(thanks|thank you|bye|goodbye)\b/.test(q)) return { text: "You're welcome! Enjoy the rest of the tour.", stop: here };
      if (/\b(are you|who are you|what are you|your name)\b/.test(q)) return { text: "I'm Sage, a cat made of dots. I'm not a language model. I match your question to notes written from the repositories, so if it isn't in my notes, I'll say so.", stop: here };
      if (/\b(contact|email|hire|hiring|linkedin|reach|resume|cv)\b/.test(q)) return { text: "I don't have contact details in my notes yet. Her GitHub profile is the best place to start.", stop: 0 };
      if (/\b(first|best|favou?rite|recommend|start with|impressive|only have)\b/.test(q) && /\b(project|repo|exhibit|see|look|start|recommend|one)\b/.test(q) && !/first (repo|github)/.test(q)) return { text: "Start with StreamForge. It has the most depth, and all 258 of its tests pass. If you're here for AI, start with Bloop.", stop: 1 };
      if (/\b(who|about)\b.*\b(sagarika|she|her|creator|author|made|built)\b/.test(q) || /\bsagarika\b/.test(q) && words(q).length === 0) return { text: "Sagarika Mishra is an AI and ML engineer. She builds AI agents, computer vision pipelines and the backend systems behind them, mostly in Python, Java and TypeScript.", stop: 0 };
      if (/\b(interest|interests|interested|passion|care about)\b/.test(q)) return { text: "What interests her most is everything around the model: which numbers it was given, what it does when it's unsure, and whether you can check its answer.", stop: 0 };
      if (/\b(how many|list|all|every)\b/.test(q) && /\b(projects?|repos?|built|exhibits?)\b/.test(q)) return { text: `There are ${all.length} on this tour: ${list(all.map(p => p.name))}.`, stop: here };
    }
    // "What uses Python?"
    const techs = [...new Set(all.flatMap(p => p.tech))].sort((a, b) => b.length - a.length).filter(t => has(q, t));
    if (!named.length && techs.length) {
      const t = techs[0], hit = all.filter(p => p.tech.some(x => x.toLowerCase() === t.toLowerCase()));
      return { text: `${t} is used in ${list(hit.map(p => p.name))}.`, stop: hit.some(p => p.stop === here) ? here : hit[0].stop };
    }
    if (!named.length && /\b(skills?|languages?|tech|stack|tools)\b/.test(q) && (here === 0 || /\b(she|her|sagarika|skills?)\b/.test(q)))
      return { text: "Mostly Python, Java and TypeScript, with LangChain and XGBoost for AI, OpenCV for vision, and FastAPI and PostgreSQL behind the scenes.", stop: 0 };
    if (!named.length && /\b(agents?|ai|machine learning|ml)\b/.test(q) && !ASPECT.some(([, r]) => r.test(q)))
      return { text: "For AI agents, see Bloop, 4thrv.ai and reddit-agent. SolarOS uses machine learning to correct its energy estimates.", stop: 2 };

    const aspects = ASPECT.filter(([, re]) => re.test(q)).map(([k]) => k);
    const pointing = /\b(it|its|this|that|here)\b/.test(q);
    let p = named[0];
    if (!p) {
      const top = search(raw)[0], local = stops[here].projects;
      const near = local.map(x => search(raw, x)[0]).sort((a, b) => b.s - a.s)[0];
      if (near && (pointing || near.s >= top.s * .6) && (near.s > 1.5 || pointing && aspects.length)) p = near.d.p;
      else if (top.s > 4.5) p = top.d.p;
    }
    if (!p) return { text: "That isn't in my notes, and I'd rather not guess. Try asking what a project does, how it works, what it's built with or what its limits are.", stop: here, miss: true };

    const src = stops[p.stop].links.find(l => l[1].toLowerCase().includes(({ leadagent: "reddit-agent", casestudies: "scraped", kornia: "kornia", fai: "faiobs", calculator: "calculator", kickload: "kickload", mindbridge: "mindbridge", urja: "urja" })[p.id] || "github")) || stops[p.stop].links[0];
    const done = text => ({ text, stop: p.stop, project: p.name, link: src });
    for (const a of aspects) {
      if (a === "tech" && p.tech.length) return done(`${p.name} is built with ${list(p.tech.filter(t => !["Java", "LLM", "RAG", "SQL"].includes(t)))}.`);
      if (p.facts[a]) return done(p.facts[a]);
    }
    if (/\b(use|uses|using)\b/.test(q) && p.tech.length) return done(`${p.name} is built with ${list(p.tech.filter(t => !["Java", "LLM", "RAG", "SQL"].includes(t)))}.`);
    if (aspects.length) return done(`I don't have notes on that for ${p.name}. Here's what I do know. ${p.facts.what}`);
    const content = words(q).filter(w => !words(p.name + " " + p.aliases.join(" ")).includes(w));
    if (content.length) { const best = search(content.join(" "), p)[0]; if (best && best.s > 2) return done(best.d.text); }
    return done(p.facts.what);
  }

  // How much each word of a question matters to the search: rarer words weigh more.
  const focus = raw => raw.trim().split(/\s+/).slice(0, 24).map(w => { const k = words(w)[0]; return [w, !k ? 0 : df[k] ? Math.min(1, Math.log(1 + docs.length / df[k]) / 3.4) : .15]; });
  root.SAGE = { stops, all, answer, focus };
  if (typeof module !== "undefined") module.exports = root.SAGE;
})(typeof window !== "undefined" ? window : globalThis);
