import { rows } from "@/lib/data/mock-interview-role-questions";

/** A second batch of role technical questions, same shape as the first (see mock-interview-role-questions.ts). */

const frontend = rows("technical", "frontend_developer", [
  ["flexgrid", "When would you use CSS Grid and when Flexbox?", "One-dimensional versus two-dimensional layout, then a real example of each.", [
    ["Flexbox lays out in one dimension", /flex|one[- ]dimension|row or (a )?column|single axis/i],
    ["Grid handles rows and columns together", /grid|two[- ]dimension|rows and columns|template/i],
    ["An example such as a navbar or page layout", /navbar|nav|card|page layout|gallery|dashboard|example/i],
    ["They can be combined", /combine|together|nest|both/i]
  ]],
  ["hooks", "What are the rules of React hooks, and how does the useEffect dependency array work?", "Top-level only, then say when an effect re-runs and what cleanup is for.", [
    ["Call hooks at the top level, in components or custom hooks", /top level|top-level|conditions?|loops?|only (call|inside)|custom hook/i],
    ["The dependency array controls when the effect runs", /depend|array|re-?run|changes?/i],
    ["Cleanup function", /clean[- ]?up|unsubscribe|return (a )?function|remove (the )?listener/i],
    ["An empty array runs once", /empty (array|dependency)|\[\]|once|on mount/i]
  ]],
  ["state", "How do you manage state in a large React application?", "Separate local, shared and server state, and say how you choose a tool for each.", [
    ["Local state with useState or useReducer", /usestate|usereducer|local state|component state/i],
    ["Shared state with context, Redux or Zustand", /context|redux|zustand|recoil|global state|store/i],
    ["Server state with caching, such as React Query or SWR", /react query|swr|server state|cach(e|ing)|fetch/i],
    ["Avoid prop drilling and keep state minimal", /prop[- ]drilling|lift|minimal|colocate|derived/i]
  ]],
  ["responsive", "How do you build a responsive layout that works on phones and desktops?", "Mobile first, flexible units, breakpoints, then test on real sizes.", [
    ["Media queries and breakpoints", /media quer|breakpoint|responsive/i],
    ["Flexible units and layouts", /flex|grid|rem|em|%|vw|clamp|fluid/i],
    ["Mobile-first approach", /mobile[- ]first|small(est)? screen/i],
    ["Testing on devices or DevTools, plus images and touch targets", /devtools|test|device|srcset|responsive images|touch/i]
  ]],
  ["testing", "How would you test a React component?", "Test what a user sees, not implementation details, and name the layers.", [
    ["Unit and component tests", /unit|component test|jest|vitest|testing library/i],
    ["Behaviour as the user sees it", /user|click|screen|render|accessible|role|behaviou?r/i],
    ["Mocking network calls", /mock|msw|stub|fake|api/i],
    ["End-to-end tests or CI", /end[- ]to[- ]end|e2e|cypress|playwright|\bci\b|snapshot/i]
  ]],
  ["xss", "What is XSS, and how do you prevent it in a front-end app?", "Untrusted input running as script; escape output and set a CSP.", [
    ["Injected script runs in another user's browser", /script|inject|malicious|untrusted|user input/i],
    ["Escape or sanitise output", /escap|sanitiz|encode|dompurify/i],
    ["Avoid dangerouslySetInnerHTML or innerHTML", /dangerouslysetinnerhtml|innerhtml|eval/i],
    ["Content Security Policy and httpOnly cookies", /csp|content security|httponly|cookie/i]
  ]],
  ["storage", "What is the difference between cookies, localStorage and sessionStorage?", "Lifetime, size, and whether the server sees it.", [
    ["Cookies are sent with requests and can expire", /cookie|sent (to|with)|server|expir/i],
    ["localStorage persists until cleared", /localstorage|persist|survives|until (cleared|deleted)/i],
    ["sessionStorage lasts for the tab", /sessionstorage|tab|session/i],
    ["Security or size trade-offs", /xss|httponly|secure|size|5 ?mb|4 ?kb|sensitive/i]
  ]]
]);

const backend = rows("technical", "backend_developer", [
  ["pagination", "How would you add pagination to an endpoint that returns thousands of rows?", "Limit and offset versus cursors, and why offset gets slow.", [
    ["Limit and offset or page parameters", /limit|offset|page|per[- ]page|skip/i],
    ["Cursor or keyset pagination", /cursor|keyset|seek|last id|after/i],
    ["Offset becomes slow on large tables", /slow|large|performance|scan|deep page/i],
    ["Stable ordering, an index, and a total count", /order by|stable|index|total|count|metadata/i]
  ]],
  ["caching", "Where and how would you add caching to a backend service?", "Pick what to cache, where, and how it gets invalidated.", [
    ["An in-memory cache such as Redis", /redis|memcached|in[- ]memory|cache/i],
    ["HTTP caching, ETags or a CDN", /http cach|etag|cache[- ]control|cdn|browser cach/i],
    ["Invalidation and TTL", /invalidat|ttl|expir|stale|evict/i],
    ["What is worth caching", /read[- ]heavy|expensive|frequently|hot data|rarely changes/i]
  ]],
  ["graphql", "What is the difference between REST and GraphQL?", "Fixed endpoints versus a query language; talk over-fetching.", [
    ["REST uses many endpoints and resources", /rest|endpoint|resource|multiple (endpoints|requests)/i],
    ["GraphQL has one endpoint and clients choose fields", /graphql|single endpoint|query|schema|ask for/i],
    ["Over-fetching and under-fetching", /over-?fetch|under-?fetch|exactly (what|the data)|extra data/i],
    ["Trade-offs such as caching and complexity", /caching|complex|n\+1|learning curve|tooling|versioning/i]
  ]],
  ["queues", "Why would you use a message queue, and what problem does it solve?", "Decouple slow work from the request, and say what happens on failure.", [
    ["Move slow or background work out of the request", /background|async|slow|offload|decouple|email|job/i],
    ["Queue or broker such as RabbitMQ, Kafka or SQS", /rabbitmq|kafka|sqs|queue|broker|bull/i],
    ["Producers and consumers", /producer|consumer|worker|publish|subscribe/i],
    ["Retries, dead letters and idempotency", /retr|dead[- ]letter|idempoten|failure|ack/i]
  ]],
  ["passwords", "How should a backend store user passwords safely?", "Never plain text; use a slow salted hash.", [
    ["Never store plain text", /plain ?text|never store|not store/i],
    ["Hash with bcrypt, argon2 or scrypt", /bcrypt|argon|scrypt|pbkdf|hash/i],
    ["A unique salt per password", /salt/i],
    ["Rate limiting or MFA to slow attackers", /rate limit|brute|lockout|mfa|two[- ]factor|pepper/i]
  ]],
  ["monolith", "What is the difference between a monolith and microservices, and when would you not use microservices?", "Start with the team and the product, not the fashion.", [
    ["A monolith is one deployable unit", /monolith|single (app|codebase|deploy)|one (app|codebase)/i],
    ["Microservices are small independent services", /microservice|independent|separate service|own (database|deploy)/i],
    ["Costs such as network calls and operations", /network|latency|complex|operational|distributed|overhead|debug/i],
    ["Start simple for small teams or early products", /small team|early|start (with|simple)|premature|startup|mvp/i]
  ]],
  ["ratelimit", "How would you rate-limit an API?", "Say what you key on, which algorithm, and what the client gets back.", [
    ["Limit per user, key or IP", /per (user|ip|key|client)|api key|ip address|identif/i],
    ["An algorithm such as token bucket or sliding window", /token bucket|leaky bucket|sliding window|fixed window|counter/i],
    ["Store counters in Redis or a gateway", /redis|gateway|nginx|middleware|store/i],
    ["Return 429 with Retry-After", /429|retry-after|too many requests|header/i]
  ]]
]);

const fullstack = rows("technical", "full_stack_developer", [
  ["validation", "Where should you validate user input in a full stack app, and why both places?", "Client for experience, server for trust.", [
    ["Client-side validation for fast feedback", /client|browser|ux|instant|feedback|form/i],
    ["The server must always validate", /server|backend|never trust|trust|bypass|untrusted/i],
    ["Shared schemas or libraries such as Zod or Joi", /zod|joi|yup|schema|shared|library/i],
    ["Sanitising and clear error messages", /sanitiz|escape|error message|status code|400|injection/i]
  ]],
  ["realtime", "How would you add real-time updates, like a live notification, to a web app?", "Compare WebSockets, server-sent events and polling.", [
    ["WebSockets", /websocket|socket\.?io|ws:\/\//i],
    ["Server-sent events or long polling", /server[- ]sent|sse|long poll|polling/i],
    ["Pushing from the server to connected clients", /push|broadcast|emit|room|connected clients|subscribe/i],
    ["Scaling or reconnection", /scal|redis|reconnect|fallback|heartbeat|auth/i]
  ]],
  ["upload", "How would you handle a file upload from the browser to storage?", "Limit and validate, stream it, and keep large files off your app server.", [
    ["A multipart form or a file input", /multipart|form data|formdata|input|multer/i],
    ["Validate type and size", /validat|size|type|mime|limit|virus|scan/i],
    ["Cloud storage such as S3, ideally a presigned URL", /s3|cloud|presigned|signed url|storage|bucket|cdn/i],
    ["Save the reference in the database, handle progress and errors", /database|url|reference|progress|error|retry/i]
  ]],
  ["authflow", "Walk through a login flow from the form to a protected page.", "Credentials, token, storage, then how a protected route checks it.", [
    ["The login form posts credentials over HTTPS", /post|credentials|https|form|email|password/i],
    ["The server verifies a hash and issues a token or session", /hash|verify|token|jwt|session|cookie/i],
    ["The client keeps it safely and sends it on requests", /httponly|cookie|header|bearer|storage|authorization/i],
    ["Protected routes or middleware check it", /protected|middleware|guard|redirect|401|route/i]
  ]],
  ["n1", "A list page makes the browser fire a request for every row. How would you diagnose and fix it?", "Open the network tab, then batch, join or cache.", [
    ["Check the network tab or logs", /network tab|devtools|log|trace|profil|measure/i],
    ["Batch the requests or return the data in one call", /batch|single (request|call|endpoint)|one request|combine|join/i],
    ["N+1 queries on the server side", /n\+1|join|populate|eager|include|prefetch/i],
    ["Caching or pagination", /cach|paginat|debounce|lazy|virtual/i]
  ]],
  ["testlayers", "What would you test in a full stack app, and at which level?", "A few end-to-end flows, many unit tests, and something in between.", [
    ["Unit tests for logic", /unit|function|jest|vitest|pure/i],
    ["API or integration tests", /integration|api test|supertest|endpoint|database/i],
    ["End-to-end tests for key flows", /end[- ]to[- ]end|e2e|cypress|playwright|login|checkout/i],
    ["Run them in CI", /\bci\b|pipeline|github actions|pre-?merge|automat/i]
  ]],
  ["gitflow", "How do you use Git when several people work on one project?", "Branches, pull requests, small commits, and how you resolve conflicts.", [
    ["Feature branches", /branch|feature/i],
    ["Pull requests and code review", /pull request|\bpr\b|review|merge request/i],
    ["Small, clear commits", /commit|message|small|atomic/i],
    ["Resolving merge conflicts, rebase or merge", /conflict|rebase|merge|pull (often|before)|up to date/i]
  ]]
]);

const analyst = rows("technical", "data_analyst", [
  ["window", "What is a SQL window function? Give an example such as a running total or a rank.", "Aggregate without collapsing rows.", [
    ["Computes across related rows without grouping them away", /window|over\(|partition|without (collapsing|grouping)|each row/i],
    ["PARTITION BY and ORDER BY", /partition by|order by/i],
    ["Examples such as ROW_NUMBER, RANK, LAG or SUM OVER", /row_number|rank|dense_rank|lag|lead|running total|sum\(.*over|moving average/i],
    ["How it differs from GROUP BY", /group by|differs|instead|keeps (all )?rows/i]
  ]],
  ["excel", "How would you use Excel to analyse a sales sheet? Name the functions and features you would reach for.", "Lookups, pivots and clean charts.", [
    ["Pivot tables", /pivot/i],
    ["Lookups such as VLOOKUP, XLOOKUP or INDEX MATCH", /vlookup|xlookup|index|match|lookup/i],
    ["Formulas such as SUMIF or COUNTIF", /sumif|countif|sumifs|if\(|formula/i],
    ["Charts, filters or conditional formatting", /chart|filter|conditional formatting|slicer|graph/i]
  ]],
  ["abtest", "How would you set up and read a simple A/B test?", "One change, random split, enough users, then a significance check.", [
    ["Two groups, control and variant, split randomly", /control|variant|random|two groups|split/i],
    ["A single metric and a hypothesis", /metric|hypothesis|conversion|goal|kpi/i],
    ["Sample size and test duration", /sample size|enough (users|data)|duration|power|run (it|the test) for/i],
    ["Statistical significance and practical impact", /significan|p[- ]value|confidence|lift|practical/i]
  ]],
  ["kpi", "How do you decide which metrics matter for a business question?", "Start from the decision, then pick a few measurable numbers.", [
    ["Start with the business goal or decision", /goal|decision|objective|question|stakeholder/i],
    ["A small set of measurable KPIs", /kpi|metric|measur|few/i],
    ["Leading versus lagging indicators", /leading|lagging|indicator/i],
    ["Clear definitions and a baseline", /defin|baseline|benchmark|target|compare/i]
  ]],
  ["corr", "What is the difference between correlation and causation? Give an example.", "Two things moving together does not mean one causes the other.", [
    ["Correlation is a relationship between variables", /correlat|relationship|move together|associat/i],
    ["Causation means one produces the other", /causat|cause|because|leads to/i],
    ["A confounding or third variable", /confound|third (variable|factor)|hidden|lurking|coincid/i],
    ["An example such as ice cream and sunburn", /ice cream|example|sales|weather|summer|for instance/i]
  ]],
  ["dashboard", "How would you design a dashboard so that managers actually use it?", "One question per view, few numbers, clear filters.", [
    ["Start from the questions it must answer", /question|goal|audience|manager|decision|purpose/i],
    ["Few key numbers, uncluttered", /simple|clutter|few|key (metric|number)|clean|focus/i],
    ["Filters, drill-down and sensible chart types", /filter|drill|interactive|chart type|slicer/i],
    ["Refresh, data trust and feedback", /refresh|up to date|trust|feedback|iterate|definition/i]
  ]],
  ["sqldup", "How would you find and remove duplicate rows in a table?", "Group and count to find them, then keep one row per key.", [
    ["GROUP BY with HAVING COUNT greater than one", /group by|having|count/i],
    ["ROW_NUMBER or DISTINCT to keep one", /row_number|distinct|partition|keep (one|the first|the latest)/i],
    ["Decide which duplicate to keep", /latest|first|most recent|timestamp|which (one|row)/i],
    ["Back up before deleting, and add a constraint", /back ?up|transaction|unique|constraint|primary key|prevent/i]
  ]]
]);

const scientist = rows("technical", "data_scientist", [
  ["l1l2", "What is regularisation, and how do L1 and L2 differ?", "A penalty on large weights; L1 can zero them out.", [
    ["Adds a penalty to reduce overfitting", /penalt|overfit|shrink|constrain|large weights/i],
    ["L1 or Lasso can produce sparse weights", /l1|lasso|sparse|zero|feature selection/i],
    ["L2 or Ridge shrinks weights smoothly", /l2|ridge|square|smooth|shrinks?/i],
    ["The strength is a hyperparameter you tune", /lambda|alpha|strength|hyperparameter|cross[- ]valid|tune/i]
  ]],
  ["features", "What is feature engineering? Give two examples.", "Turn raw columns into inputs a model can learn from.", [
    ["Creating or transforming input variables", /feature|transform|create|derive|new (column|variable)/i],
    ["Encoding categorical variables", /one[- ]hot|encod|categor|label/i],
    ["Scaling or normalising numbers", /scal|normali[sz]|standardi[sz]|min[- ]?max|log/i],
    ["Dates, ratios, interactions or domain knowledge", /date|ratio|interaction|domain|aggregate|bin/i]
  ]],
  ["cv", "What is cross-validation and why is it better than a single train-test split?", "Use all the data to estimate performance more reliably.", [
    ["Split into k folds, train and validate on rotating folds", /fold|k-?fold|rotate|each (part|fold)|split/i],
    ["A more reliable estimate of performance", /reliab|variance|stable|average|robust|less (luck|dependent)/i],
    ["Helps with model selection and tuning", /select|tun|compare|hyperparameter|grid search/i],
    ["Never touch the final test set, or stratify for imbalance", /test set|hold[- ]?out|stratif|leak|time series/i]
  ]],
  ["forest", "How does a random forest differ from a single decision tree?", "Many trees, each on a random sample, voting together.", [
    ["A single tree overfits easily", /overfit|single tree|high variance|memori[sz]/i],
    ["Many trees trained on bootstrapped samples", /bootstrap|bagging|many trees|ensemble|random (sample|subset)/i],
    ["Random subsets of features at each split", /random (subset|features)|feature subset|decorrelat/i],
    ["Averaging or voting, and feature importance", /averag|vot|importance|less variance/i]
  ]],
  ["pca", "What does PCA do, and when would you use it?", "Fewer dimensions that keep most of the variance.", [
    ["Reduces dimensions", /dimension|reduce|fewer (features|variables)|compress/i],
    ["Keeps the directions of maximum variance", /variance|principal component|eigen|direction/i],
    ["Use for visualisation, noise or speed", /visuali[sz]|noise|speed|correlated|multicollinear/i],
    ["Scale first, and components are harder to interpret", /scal|standardi[sz]|interpret|lose|unsupervised/i]
  ]],
  ["regmetrics", "How do you evaluate a regression model?", "Error in the units of the target, plus how much variance it explains.", [
    ["MAE or RMSE", /mae|rmse|mse|mean (absolute|squared)|error/i],
    ["R-squared", /r[- ]?squared|r2|coefficient of determination|variance explained/i],
    ["Residual plots", /residual|plot|pattern|heteroscedastic/i],
    ["Compare against a baseline and check on held-out data", /baseline|test set|held[- ]out|validation|mean predictor/i]
  ]],
  ["missing", "How do you handle missing values in a dataset?", "First ask why they are missing, then pick a fix.", [
    ["Understand why the data is missing", /why|reason|missing (at random|completely)|mechanism|pattern|systematic/i],
    ["Drop rows or columns when appropriate", /drop|delete|remove/i],
    ["Impute with mean, median, mode or a model", /imput|mean|median|mode|knn|fill/i],
    ["A missing indicator, and avoid leakage", /indicator|flag|leak|after (the )?split|train (set )?only/i]
  ]]
]);

const ml = rows("technical", "ai_ml_engineer", [
  ["loss", "How do you choose a loss function for a problem?", "Match the loss to the task and to the errors you care about.", [
    ["Regression uses MSE or MAE", /mse|mae|regression|squared|huber/i],
    ["Classification uses cross-entropy", /cross[- ]entropy|log loss|classification|softmax|sigmoid/i],
    ["Imbalance, weights or focal loss", /imbalanc|weight|focal|class/i],
    ["The loss must be differentiable and reflect the real objective", /differentiab|objective|metric|business|align/i]
  ]],
  ["dropout", "What are dropout and batch normalisation, and what do they help with?", "Regularisation versus stable, faster training.", [
    ["Dropout randomly switches off neurons while training", /dropout|randomly|switch|turn off|drop/i],
    ["It reduces overfitting", /overfit|regulari[sz]|generali[sz]|co-?adapt/i],
    ["Batch norm normalises layer inputs", /batch norm|normali[sz]|mean and variance|activations/i],
    ["Faster, more stable training", /faster|stable|learning rate|converge|vanishing/i]
  ]],
  ["embeddings", "What is an embedding, and why are embeddings useful?", "Dense vectors where similar things sit close together.", [
    ["A dense vector representing something such as a word", /vector|dense|represent|numbers|dimension/i],
    ["Similar items are close in the space", /similar|close|distance|cosine|semantic|nearest/i],
    ["Learned from data, such as word2vec or a transformer", /learn|word2vec|bert|transformer|train|pretrain/i],
    ["Uses such as search, recommendations or clustering", /search|recommend|cluster|retriev|rag|classification/i]
  ]],
  ["llm", "How would you decide between prompting, retrieval and fine-tuning for an LLM feature?", "Start with the cheapest option and escalate with evidence.", [
    ["Prompting first, since it is cheap", /prompt|few[- ]shot|instruction|cheapest|start (with|simple)/i],
    ["Retrieval (RAG) for fresh or private knowledge", /rag|retriev|vector (db|database|store)|knowledge|documents|context/i],
    ["Fine-tuning for style, format or domain behaviour", /fine[- ]?tun|lora|style|format|domain|consistent/i],
    ["Evaluate with a test set, and watch cost and hallucination", /evaluat|test set|cost|latency|hallucinat|metric|guardrail/i]
  ]],
  ["tuning", "How do you tune hyperparameters efficiently?", "Validate properly and search smarter than by hand.", [
    ["Grid or random search", /grid search|random search|search/i],
    ["Bayesian optimisation or tools such as Optuna", /bayesian|optuna|hyperband|ray tune|keras tuner/i],
    ["Use a validation set or cross-validation", /validation|cross[- ]valid|hold[- ]?out|test set/i],
    ["Track experiments and use early stopping", /track|log|mlflow|weights|early stopping|reproduc/i]
  ]],
  ["gpu", "Your model trains too slowly. What do you check and change?", "Find the bottleneck before buying more hardware.", [
    ["Profile to find the bottleneck", /profil|bottleneck|measure|data loading|utili[sz]ation/i],
    ["Use a GPU, mixed precision or larger batches", /gpu|mixed precision|fp16|batch size|tpu/i],
    ["Faster data pipelines or caching", /data (loader|pipeline|loading)|prefetch|cache|workers|parallel/i],
    ["A smaller model, distillation or distributed training", /smaller model|distill|prun|quantiz|distributed|multi[- ]gpu|checkpoint/i]
  ]],
  ["fairness", "How would you check whether a model is biased or unfair, and what could you do about it?", "Slice the metrics by group, then fix the data or the objective.", [
    ["Biased data can create biased models", /biased data|representat|historical|sample|skew/i],
    ["Evaluate metrics per group or slice", /per group|slice|subgroup|group|demographic|disparit/i],
    ["Mitigate with data, thresholds or constraints", /rebalanc|reweigh|threshold|constraint|mitigat|collect more/i],
    ["Explainability, monitoring and human review", /explain|shap|lime|monitor|human|audit|transparen/i]
  ]]
]);

const designer = rows("technical", "ui_ux_designer", [
  ["wireframe", "What is the difference between a wireframe, a mockup and a prototype?", "Structure, then visual design, then interaction.", [
    ["Wireframe shows structure and layout", /wireframe|low[- ]fidelity|structure|layout|boxes|grayscale/i],
    ["Mockup adds colour, type and visual detail", /mockup|high[- ]fidelity|visual|colou?r|typography|static/i],
    ["Prototype is clickable and shows interaction", /prototype|click|interact|flow|figma|test/i],
    ["When you use each, from cheap to costly", /early|cheap|iterate|stakeholder|test|stage|fidelity/i]
  ]],
  ["persona", "What are user personas and user journeys, and how do you use them?", "Who the user is and what they go through, grounded in research.", [
    ["A persona represents a typical user", /persona|typical user|represent|archetype|segment/i],
    ["Based on research, not guesses", /research|interview|survey|data|evidence|observ/i],
    ["A journey map shows steps, feelings and pain points", /journey|step|pain point|touchpoint|emotion|stage|map/i],
    ["Use them to prioritise and decide", /priorit|decision|opportunit|focus|empathy|design (choices|decisions)/i]
  ]],
  ["heuristics", "Name some usability heuristics you apply when you review an interface.", "Visibility of status, error prevention, consistency.", [
    ["Visibility of system status", /status|feedback|loading|progress|know what.*happening/i],
    ["Consistency and standards", /consisten|standard|convention|familiar/i],
    ["Error prevention and recovery", /error|undo|prevent|recover|confirm/i],
    ["Nielsen's heuristics or recognition over recall", /nielsen|heuristic|recognition|recall|flexib|minimal|help/i]
  ]],
  ["typecolor", "How do you choose typography and colours for a product?", "Readability and meaning first, personality second.", [
    ["Legible type with a clear scale", /legib|readab|scale|size|hierarchy|font|weight/i],
    ["A small palette with a purpose for each colour", /palette|primary|accent|brand|meaning|semantic|purpose/i],
    ["Contrast and accessibility", /contrast|wcag|accessib|colou?r[- ]?blind/i],
    ["Consistency through tokens or a system", /consisten|system|token|style guide|limit/i]
  ]],
  ["mobilefirst", "What does mobile-first design mean, and what changes when you design for touch?", "Start from the smallest screen and the most important content.", [
    ["Start from the smallest screen", /small(est)?|mobile[- ]first|constraint|first/i],
    ["Prioritise content and actions", /priorit|essential|core|progressive|important/i],
    ["Touch targets, thumb reach and gestures", /touch|thumb|tap|44|gesture|reach|target size/i],
    ["Scale up with breakpoints and test on real devices", /breakpoint|scale up|responsive|real device|test|performance/i]
  ]],
  ["critique", "How do you critique your own design before showing it to anyone?", "Check it against the user's goal, then against a checklist.", [
    ["Check it against the user goal", /user goal|task|problem|brief|requirement|objective/i],
    ["Walk through the flow as a first-time user", /first[- ]time|walk ?through|flow|fresh eyes|step/i],
    ["Heuristics, accessibility and consistency checks", /heuristic|accessib|consisten|contrast|checklist|alignment/i],
    ["Ask for feedback and iterate", /feedback|peer|team|test|iterate|review/i]
  ]],
  ["uxmetrics", "How do you measure whether a design change improved the user experience?", "Pick a behaviour metric and a satisfaction metric, then compare.", [
    ["Task success, completion rate or time on task", /task success|completion|time on task|error rate|conversion|drop[- ]?off/i],
    ["Satisfaction scores such as SUS, NPS or CSAT", /sus|nps|csat|satisfaction|survey|rating/i],
    ["A/B testing or before-and-after comparison", /a\/b|ab test|compare|before and after|baseline|experiment/i],
    ["Qualitative feedback and analytics", /qualitative|interview|session|analytics|heatmap|feedback|recording/i]
  ]]
]);

const devops = rows("technical", "devops_engineer", [
  ["branching", "What Git branching strategy would you suggest for a team that deploys often?", "Short-lived branches and a trunk that is always releasable.", [
    ["Trunk-based development or short-lived branches", /trunk|short[- ]lived|feature branch|main/i],
    ["Pull requests with automated checks", /pull request|\bpr\b|review|checks|status/i],
    ["Compare with GitFlow and long-lived branches", /gitflow|git flow|release branch|long[- ]lived|develop branch/i],
    ["Feature flags or small frequent merges", /feature flag|toggle|small|frequent|merge often/i]
  ]],
  ["linuxdebug", "A Linux server is slow. Which commands do you run to find out why?", "CPU, memory, disk and network, in that order.", [
    ["CPU and processes with top or htop", /top|htop|ps|cpu|load average|process/i],
    ["Memory with free or vmstat", /free|vmstat|memory|swap|oom/i],
    ["Disk with df, du or iostat", /\bdf\b|\bdu\b|iostat|disk|inode|space/i],
    ["Network and logs with netstat, ss or journalctl", /netstat|\bss\b|network|journalctl|logs?|dmesg|tail/i]
  ]],
  ["secrets", "How do you manage secrets such as API keys and database passwords in a pipeline?", "Never in the repo; use a vault and rotate.", [
    ["Never commit secrets to Git", /never|not (in|commit)|repository|repo|git|\.env/i],
    ["A secret manager or vault", /vault|secrets? manager|kms|parameter store|key vault|github secrets/i],
    ["Inject at runtime as environment variables", /environment variable|env var|inject|runtime|mount/i],
    ["Rotation, least privilege and scanning", /rotat|least privilege|scan|audit|expire|short[- ]lived/i]
  ]],
  ["loadbalancer", "What does a load balancer or reverse proxy such as Nginx do?", "Spread traffic, hide servers, terminate TLS.", [
    ["Distributes traffic across servers", /distribut|spread|balanc|multiple (servers|instances)|round[- ]robin/i],
    ["Health checks and failover", /health check|failover|unhealthy|remove|redundan/i],
    ["TLS termination, caching or routing", /tls|ssl|cach|rout|path|host|compress/i],
    ["Reverse proxy hides the backend", /reverse proxy|hides?|single entry|forward/i]
  ]],
  ["compose", "How do containers talk to each other and keep data, for example in Docker Compose?", "Networks for traffic, volumes for data.", [
    ["Services share a network and reach each other by name", /network|service name|dns|hostname|bridge|port/i],
    ["Volumes persist data", /volume|persist|bind mount|data (survives|is kept)|database/i],
    ["Environment variables and config", /environment|env file|config|variable/i],
    ["Ports exposed to the host, depends_on and healthchecks", /port|expose|depends_on|health ?check|publish/i]
  ]],
  ["autoscale", "How does autoscaling work, and what would you scale on?", "Pick a signal, set bounds, and watch for flapping.", [
    ["Add or remove instances automatically", /add|remove|scale (out|in|up|down)|instances|replicas|automatic/i],
    ["A metric such as CPU, memory or request rate", /cpu|memory|request|queue (length|depth)|metric|latency/i],
    ["Minimum, maximum and cooldown settings", /minimum|maximum|min\b|max\b|cooldown|stabili[sz]ation|flapping/i],
    ["Horizontal versus vertical, and stateless services", /horizontal|vertical|stateless|hpa|warm[- ]?up/i]
  ]],
  ["devsecops", "What does shifting security left mean in a CI/CD pipeline?", "Find problems when they are cheap to fix.", [
    ["Check security early in development", /early|shift left|before (deploy|production|merge)|cheap|developer/i],
    ["Static analysis and dependency scanning", /sast|static|dependency|dependabot|snyk|scan|sca/i],
    ["Container image and secret scanning", /image scan|trivy|container|secret scan|gitleaks|vulnerabilit/i],
    ["Fail the build on serious findings", /fail|block|gate|policy|break the build|severity/i]
  ]]
]);

const cloud = rows("technical", "cloud_engineer", [
  ["storage", "What is the difference between object, block and file storage? Give a use for each.", "Think S3, EBS and EFS.", [
    ["Object storage such as S3, for files and backups", /object|s3|blob|bucket|backup|static (files|assets)/i],
    ["Block storage such as EBS, for disks and databases", /block|ebs|disk|volume|database|low latency/i],
    ["File storage such as EFS, shared across servers", /file (storage|system)|efs|nfs|shared|mount/i],
    ["Cost, speed or durability differences", /cost|cheap|fast|durab|iops|scal|latency/i]
  ]],
  ["cdn", "What is a CDN and when would you add one?", "Serve content from a location near the user.", [
    ["Caches content at edge locations near users", /edge|cache|near|closer|location|pop/i],
    ["Lower latency and less load on the origin", /latency|faster|load|origin|bandwidth/i],
    ["Static assets, video or APIs", /static|image|video|asset|api|website/i],
    ["Examples and cache invalidation or TTL", /cloudfront|cloudflare|akamai|fastly|invalidat|ttl|cache[- ]control/i]
  ]],
  ["manageddb", "Why use a managed database service instead of running one yourself on a server?", "Operations you stop doing, and what you give up.", [
    ["Automated backups and patching", /backup|patch|update|maintenance|automat/i],
    ["High availability and scaling are built in", /availab|replica|failover|multi[- ]az|scal/i],
    ["Less operational work", /operation|manage|time|overhead|focus on (the )?(app|product)/i],
    ["Trade-offs such as cost and less control", /cost|control|lock[- ]?in|customi[sz]|price|limits/i]
  ]],
  ["shared", "What is the shared responsibility model?", "The provider secures the cloud, you secure what you put in it.", [
    ["The provider secures the infrastructure", /provider|aws|azure|gcp|data cent|hardware|physical|of the cloud/i],
    ["The customer secures their data, access and configuration", /customer|you|data|access|configur|iam|in the cloud/i],
    ["It shifts by service type", /iaas|paas|saas|depends|varies|managed|service model/i],
    ["An example such as a public bucket", /bucket|misconfig|patch|os|encrypt|example|firewall/i]
  ]],
  ["encryption", "How do you protect data at rest and in transit in the cloud?", "Encrypt both, and manage the keys.", [
    ["TLS in transit", /tls|https|ssl|in transit|vpn/i],
    ["Encryption at rest", /at rest|encrypt|aes|disk|storage/i],
    ["Key management such as KMS", /kms|key management|keys?|rotate|hsm|customer[- ]managed/i],
    ["Access control and auditing", /iam|access|audit|log|least privilege|policy/i]
  ]],
  ["containers", "When would you run containers on the cloud instead of virtual machines, and what do ECS or Kubernetes add?", "Density and portability versus the effort of orchestration.", [
    ["Containers are lighter and start faster than VMs", /light|fast|start|boot|overhead|density|image/i],
    ["Portable and consistent environments", /portab|consisten|same (environment|image)|works everywhere|immutable/i],
    ["Orchestration with ECS, EKS or Kubernetes", /orchestrat|ecs|eks|kubernetes|k8s|fargate|schedul/i],
    ["VMs still fit some workloads", /vm|virtual machine|legacy|isolation|stateful|license/i]
  ]],
  ["region", "How do you choose a cloud region for an application?", "Latency, rules, services and price.", [
    ["Latency to users", /latency|close|users|distance|nearest|performance/i],
    ["Data residency and compliance", /residen|complian|gdpr|law|regulat|sovereign/i],
    ["Service availability and price", /available|service|price|cost|feature/i],
    ["Multi-region for resilience", /multi[- ]region|disaster|failover|resilien|replicat|backup/i]
  ]]
]);

const security = rows("technical", "cybersecurity_engineer", [
  ["xss", "What is cross-site scripting, and how do you defend against it?", "Untrusted input run as script; encode output.", [
    ["Injected script runs in a victim's browser", /script|inject|victim|browser|javascript|untrusted/i],
    ["Stored, reflected and DOM-based variants", /stored|reflected|dom[- ]based|persistent/i],
    ["Output encoding and input validation", /encod|escap|sanitiz|validat/i],
    ["CSP and httpOnly cookies", /csp|content security|httponly|cookie|framework/i]
  ]],
  ["csrf", "What is CSRF, and how do you prevent it?", "The browser sends cookies for you; require something an attacker cannot forge.", [
    ["A forged request using the victim's logged-in session", /forg|logged[- ]in|session|cookie|victim|trick|another site/i],
    ["Anti-CSRF tokens", /csrf token|anti-?csrf|synchroni[sz]er|token/i],
    ["SameSite cookies", /samesite|same[- ]site/i],
    ["Check Origin or Referer, require re-authentication", /origin|referer|header|re-?auth|custom header|double[- ]submit/i]
  ]],
  ["hashing", "What is the difference between hashing, encryption and encoding?", "One-way, two-way with a key, and neither is secure.", [
    ["Hashing is one-way", /one[- ]way|hash|irreversible|digest|sha|integrity/i],
    ["Encryption is reversible with a key", /encrypt|decrypt|key|reversible|aes|confidential/i],
    ["Encoding is not security", /encod|base64|not (secure|security)|format|representation/i],
    ["Examples: passwords are hashed, data is encrypted", /password|salt|bcrypt|example|data at rest|tls/i]
  ]],
  ["ports", "How would you scan a network to find open ports and services, and what do you do with the result?", "Only on systems you are authorised to test.", [
    ["Tools such as Nmap", /nmap|scan|masscan/i],
    ["Open ports and service versions", /port|service|version|banner|tcp|udp/i],
    ["Authorisation and scope first", /authori[sz]|permission|scope|legal|rules of engagement|written/i],
    ["Close what is unnecessary and patch the rest", /close|patch|firewall|harden|disable|report|prioriti[sz]/i]
  ]],
  ["siem", "What is a SIEM, and how do logs help you detect an attack?", "Collect, correlate, alert.", [
    ["Centralises logs from many sources", /central|collect|aggregat|many sources|log/i],
    ["Correlation rules and alerting", /correlat|rule|alert|detect|use case/i],
    ["Examples such as failed logins or unusual traffic", /failed login|brute|unusual|anomal|lateral|exfiltrat|example/i],
    ["Tools and triage", /splunk|elk|sentinel|wazuh|qradar|triage|false positive|analyst/i]
  ]],
  ["ransomware", "What would you do in the first hour of a ransomware incident?", "Contain first, then investigate, then restore from clean backups.", [
    ["Isolate affected machines from the network", /isolat|disconnect|contain|segment|quarantine|unplug/i],
    ["Preserve evidence and find the entry point", /evidence|forensic|logs|entry point|root cause|scope|investigat/i],
    ["Restore from clean backups, do not just pay", /backup|restore|rebuild|not pay|clean/i],
    ["Communicate and follow the incident plan", /communicat|incident (response )?plan|notify|stakeholder|legal|report/i]
  ]],
  ["tls", "Explain how a TLS handshake establishes a secure connection.", "Agree on settings, prove identity, derive a shared key.", [
    ["Client and server agree on version and ciphers", /hello|cipher|version|negotiat|agree/i],
    ["The server proves its identity with a certificate", /certificate|ca\b|authority|identity|public key|verify|trust/i],
    ["A shared session key is derived", /session key|key exchange|diffie|ecdhe|symmetric|shared (secret|key)/i],
    ["Then data is encrypted symmetrically", /encrypted|symmetric|aes|data|record|forward secrecy/i]
  ]]
]);

export const EXTRA_ROLE_QUESTIONS = [
  ...frontend,
  ...backend,
  ...fullstack,
  ...analyst,
  ...scientist,
  ...ml,
  ...designer,
  ...devops,
  ...cloud,
  ...security
];
