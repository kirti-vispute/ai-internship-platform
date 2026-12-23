import { rows } from "@/lib/data/mock-interview-role-questions";

/** A third batch of role technical questions, same shape as the first two. */

const frontend = rows("technical", "frontend_developer", [
  ["specificity", "How does CSS specificity work, and how do you avoid fighting it?", "Inline, id, class, element; then structure your CSS so you rarely need !important.", [
    ["Order of specificity", /specificity|id|class|element|inline|selector/i],
    ["The cascade and source order", /cascade|order|later|override|inherit/i],
    ["Why !important is a last resort", /!important|important|avoid|last resort/i],
    ["Scalable CSS such as BEM, modules or utility classes", /bem|module|utility|tailwind|scope|naming|component/i]
  ]],
  ["bundlers", "What does a bundler such as Vite or Webpack do, and what is code splitting?", "Many modules in, a few optimised files out.", [
    ["Combines and transforms modules", /bundle|combine|module|transpil|babel|minif/i],
    ["Code splitting and lazy loading", /code[- ]split|lazy|dynamic import|chunk|on demand/i],
    ["Tree shaking and smaller bundles", /tree[- ]shak|dead code|smaller|size|unused/i],
    ["Dev server, hot reload, caching with hashes", /hot|hmr|dev server|hash|cach|source map/i]
  ]],
  ["typescript", "Why use TypeScript over plain JavaScript on a bigger project?", "Catch mistakes early and make code easier to change.", [
    ["Static types catch errors before running", /static|type|compile|catch|early|error/i],
    ["Better editor support and refactoring", /autocomplete|intellisense|editor|refactor|navigation/i],
    ["Interfaces for props and API data", /interface|props|generic|api|shape|contract/i],
    ["Costs such as setup and learning, or any escape hatches", /setup|learning curve|any\b|overhead|build step|strict/i]
  ]],
  ["datafetch", "How do you handle loading and error states when a component fetches data?", "Show something for every state, not just success.", [
    ["Loading indicator or skeleton", /loading|spinner|skeleton|pending|placeholder/i],
    ["Error message with a retry", /error|retry|fail|message|fallback/i],
    ["Empty state", /empty|no (data|results)|nothing/i],
    ["Cancelling or caching with a library such as React Query", /abort|cancel|cache|react query|swr|race|stale/i]
  ]],
  ["vitals", "What are Core Web Vitals and how would you improve them?", "Loading, interaction and layout stability.", [
    ["LCP, the largest contentful paint", /lcp|largest contentful|loading/i],
    ["INP or FID, interaction responsiveness", /inp|fid|interaction|responsive|input delay/i],
    ["CLS, layout shift", /cls|layout shift|shift|dimensions|reserve space/i],
    ["Fixes such as images, fonts and less JavaScript", /image|font|javascript|preload|lazy|cdn|compress|defer/i]
  ]],
  ["forms", "How would you build a form that is accessible and validated well?", "Labels, errors the user can understand, and keyboard use.", [
    ["Labels tied to inputs", /label|for=|htmlfor|aria-label|placeholder/i],
    ["Clear inline error messages", /error message|inline|aria-live|aria-describedby|helpful|explain/i],
    ["Client and server validation", /client|server|validat|schema|zod|yup/i],
    ["Keyboard use, input types and preventing double submit", /keyboard|tab|input type|autocomplete|disable|double|submit|focus/i]
  ]],
  ["thisbind", "How does `this` work in JavaScript, and what do call, apply and bind do?", "It depends on how the function is called; arrow functions inherit it.", [
    ["this depends on the call site", /call site|how (it|the function) is called|context|object|depends/i],
    ["call, apply and bind set this explicitly", /call|apply|bind/i],
    ["Arrow functions capture this lexically", /arrow|lexical|inherit|enclosing/i],
    ["A common bug such as a lost this in callbacks", /callback|event handler|lost|undefined|class method|setTimeout/i]
  ]],
  ["animation", "How do you build smooth animations on the web without hurting performance?", "Animate only what the compositor can handle.", [
    ["Prefer transform and opacity", /transform|opacity|compositor|gpu/i],
    ["Avoid layout-triggering properties", /layout|reflow|repaint|width|top|left|paint/i],
    ["CSS transitions versus requestAnimationFrame or a library", /transition|requestanimationframe|raf|keyframes|framer|gsap|library/i],
    ["Respect reduced motion and measure frame rate", /reduced motion|prefers-reduced|60 ?fps|devtools|profil|accessib/i]
  ]]
]);

const backend = rows("technical", "backend_developer", [
  ["orm", "What are the pros and cons of using an ORM instead of writing raw SQL?", "Speed of development versus control and performance.", [
    ["Faster development and less boilerplate", /faster|boilerplate|productiv|mapping|models?|migrations?/i],
    ["Safer defaults such as parameterised queries", /sql injection|parameteri[sz]|safe|escap|validat/i],
    ["Hidden inefficiency such as N+1 queries", /n\+1|inefficien|slow|generated|overhead|performance/i],
    ["Raw SQL for complex queries", /raw sql|complex|custom query|reporting|escape hatch|query builder/i]
  ]],
  ["errors", "How should a backend report errors to clients?", "The right status code, a consistent body, and no secrets.", [
    ["Correct HTTP status codes", /400|401|403|404|409|422|500|status code/i],
    ["A consistent error format", /consisten|format|json|code|message|structure/i],
    ["Do not leak internals or stack traces", /stack trace|leak|internal|sensitive|secret|generic message/i],
    ["Log details server-side with a request id", /log|request id|correlation|trace|monitor|sentry/i]
  ]],
  ["logging", "How do you log and monitor a backend service in production?", "Structured logs, metrics and alerts.", [
    ["Structured logs with levels", /structured|json|level|info|warn|error|debug/i],
    ["Metrics such as latency and error rate", /metric|latency|error rate|throughput|prometheus|dashboard/i],
    ["Alerts and on-call", /alert|pager|on-?call|threshold|notify/i],
    ["Tracing and not logging secrets", /trac(e|ing)|correlation|request id|secret|pii|mask|redact/i]
  ]],
  ["migrations", "How do you change a database schema safely in a live system?", "Small backwards-compatible steps and a way back.", [
    ["Use versioned migrations", /migration|version|script|flyway|knex|alembic|sequelize/i],
    ["Backwards-compatible changes in several steps", /backwards?[- ]compatible|expand and contract|add (the )?column|nullable|two (steps|phases)|deploy order/i],
    ["Test on a copy and back up first", /test|staging|copy|backup|dry run/i],
    ["Plan the rollback and avoid long locks", /rollback|revert|lock|downtime|large table|online/i]
  ]],
  ["locking", "Two users buy the last item at the same time. How do you stop overselling?", "Make the check-and-update atomic.", [
    ["This is a race condition on shared data", /race|concurren|same time|simultaneous|shared/i],
    ["Transactions or atomic updates", /transaction|atomic|update .* where|isolation|conditional update/i],
    ["Locking, either pessimistic or optimistic", /lock|optimistic|pessimistic|version|select for update|compare and swap/i],
    ["Handle the failure gracefully, and idempotency", /retry|error|message|idempoten|queue|unique|constraint/i]
  ]],
  ["versioning", "How would you version an API without breaking existing clients?", "Never change the meaning of what clients already use.", [
    ["Version in the URL or a header", /url|\/v1|header|accept|query param|version/i],
    ["Prefer additive, backwards-compatible changes", /additive|backwards?[- ]compatible|add (new )?fields?|optional|not remove/i],
    ["Deprecation with notice and a timeline", /deprecat|sunset|notice|timeline|migrate|communicat/i],
    ["Contract tests or documentation", /contract|test|openapi|swagger|document|changelog/i]
  ]],
  ["apitesting", "How would you test a backend API?", "A few layers, with a real database for the important paths.", [
    ["Unit tests for business logic", /unit|function|service|mock|jest|pytest/i],
    ["Integration tests against endpoints", /integration|supertest|endpoint|request|http|status code/i],
    ["A test database or containers", /test database|docker|testcontainer|in[- ]memory|seed|fixture/i],
    ["Auth, validation and error cases, and CI", /auth|validation|edge case|negative|error|\bci\b|coverage/i]
  ]],
  ["scaling", "How do you scale a backend as traffic grows? Why does being stateless help?", "Scale out behind a load balancer; keep state in shared stores.", [
    ["Horizontal versus vertical scaling", /horizontal|vertical|scale (out|up)|more (servers|instances)/i],
    ["A load balancer in front", /load balanc|nginx|round robin|traffic/i],
    ["Stateless services, with state in a DB or Redis", /stateless|session|redis|shared|database|sticky/i],
    ["Database scaling and caching", /replica|read replica|shard|cache|index|queue|cdn/i]
  ]]
]);

const fullstack = rows("technical", "full_stack_developer", [
  ["spa", "When would you pick a server-rendered framework like Next.js over a plain single-page app?", "Think first load, SEO and where the data is fetched.", [
    ["Server rendering gives faster first paint and SEO", /seo|first paint|initial|crawl|server[- ]render|ssr|ssg/i],
    ["A SPA suits logged-in, interactive apps", /spa|single[- ]page|dashboard|behind (a )?login|interactive|client[- ]side/i],
    ["Data fetching and hydration", /fetch|hydrat|api|server component|static|isr/i],
    ["Trade-offs such as server cost and complexity", /cost|complex|trade[- ]?off|hosting|infrastructure|caching/i]
  ]],
  ["envconfig", "How do you manage configuration and secrets across local, staging and production?", "Same code, different environment variables.", [
    ["Environment variables, not hard-coded values", /environment variable|\.env|config|not hard[- ]?cod/i],
    ["Separate environments", /local|staging|production|dev|environment/i],
    ["Secrets stay out of Git", /secret|git|ignore|vault|secrets? manager|never commit/i],
    ["Validate config at startup", /validate|startup|fail fast|schema|missing/i]
  ]],
  ["cachelayers", "Where can data be cached between the browser and the database?", "Walk the path outward from the database.", [
    ["Browser cache and HTTP headers", /browser|http|cache[- ]control|etag|headers/i],
    ["CDN at the edge", /cdn|edge|cloudfront|cloudflare/i],
    ["Server or Redis cache", /redis|memory|server|application cache|memcached/i],
    ["Invalidation and staleness", /invalidat|stale|expire|ttl|fresh|consisten/i]
  ]],
  ["errorflow", "How do you handle errors end to end, from the database to what the user sees?", "Catch at the right layer and tell people something useful.", [
    ["Catch and translate errors on the server", /try|catch|middleware|status code|handler|translate/i],
    ["Friendly messages in the UI", /message|toast|banner|user[- ]friendly|retry|fallback/i],
    ["Log details and track errors", /log|sentry|monitor|track|trace|request id/i],
    ["Error boundaries or global handlers", /error boundary|global|boundary|unhandled|crash/i]
  ]],
  ["listing", "How would you build a long list in the UI that loads data efficiently, end to end?", "Paginate or stream, and keep the browser light.", [
    ["Server-side pagination or cursors", /pagination|cursor|limit|offset|page|infinite/i],
    ["Infinite scroll or load more in the UI", /infinite scroll|load more|intersection observer|scroll/i],
    ["Virtualised rendering for big lists", /virtual|windowing|react-window|render only|visible/i],
    ["Indexes, sorting, filtering on the server", /index|sort|filter|query|search param|debounce/i]
  ]],
  ["search", "How would you add search to a product page?", "Debounce on the client, an index on the server.", [
    ["Debounce input on the client", /debounce|throttle|typing|keystroke/i],
    ["Server query with an index or full-text search", /index|full[- ]text|like|elastic|search engine|atlas|query/i],
    ["Pagination and relevance", /relevan|rank|paginat|limit|sort/i],
    ["Empty and error states, plus accessibility", /empty|no results|error|loading|aria|keyboard/i]
  ]],
  ["whereslow", "A page is slow. How do you find out whether the problem is the frontend, the backend or the database?", "Measure each hop, not guess.", [
    ["Network tab to see timings", /network|devtools|waterfall|timing|lighthouse/i],
    ["Backend timing and logs or profiling", /backend|server|log|profil|apm|trace|endpoint/i],
    ["Slow queries and indexes", /query|index|explain|slow log|database|n\+1/i],
    ["Fix the biggest cost first", /biggest|bottleneck|first|measure|priorit|before and after/i]
  ]],
  ["secbasics", "What are the basic security measures you would put on a full stack web app?", "HTTPS, validation, safe auth, dependencies.", [
    ["HTTPS everywhere", /https|tls|ssl|encrypt/i],
    ["Validate and sanitise input, avoid injection and XSS", /validat|sanitiz|sql injection|xss|escape|parameteri[sz]ed/i],
    ["Secure authentication and sessions", /hash|bcrypt|httponly|cookie|jwt|session|mfa|rate limit/i],
    ["Dependencies, headers and least privilege", /dependenc|npm audit|helmet|cors|csp|least privilege|update|header/i]
  ]]
]);

const analyst = rows("technical", "data_analyst", [
  ["nulls", "How do NULLs behave in SQL, and how do you handle them in a query?", "NULL is unknown, not zero or empty.", [
    ["NULL means unknown, not zero or empty", /unknown|missing|not (zero|empty)|absence|null/i],
    ["Use IS NULL, not = NULL", /is null|is not null|= ?null/i],
    ["COALESCE or IFNULL to replace them", /coalesce|ifnull|isnull|nvl|replace/i],
    ["Effects on aggregates and joins", /count|sum|avg|aggregate|join|comparison|ignore/i]
  ]],
  ["cohort", "What is cohort or retention analysis, and what would you learn from it?", "Group users by when they joined and follow them over time.", [
    ["Group users by sign-up period", /cohort|group|sign[- ]?up|joined|acquisition/i],
    ["Track behaviour over time", /retention|over time|\bweeks?\b|\bmonths?\b|return|churn|repeat/i],
    ["Compare cohorts, such as before and after a change", /compare|before and after|launch|release|improv|campaign/i],
    ["A retention table or curve", /table|heatmap|curve|chart|triangle|visual/i]
  ]],
  ["outliers", "How do you detect outliers, and when would you remove one?", "Find them first, then decide with context.", [
    ["Detect with box plots, z-scores or the IQR rule", /box plot|boxplot|z[- ]score|iqr|standard deviation|quartile|visuali[sz]e|scatter/i],
    ["Check if it is an error or a real value", /error|typo|real|valid|genuine|legit|investigate|data entry/i],
    ["Options: keep, cap, transform or remove", /cap|winsori|transform|log|remove|keep|separate/i],
    ["Document the decision and its impact", /document|impact|result|report|note|sensitiv/i]
  ]],
  ["sampling", "What is the difference between a sample and a population, and what can go wrong with a sample?", "Sampling bias and size.", [
    ["Population versus sample", /population|sample|subset|whole group/i],
    ["Random and representative sampling", /random|representative|stratif|unbiased/i],
    ["Sampling bias such as survivorship or self-selection", /bias|survivorship|self[- ]selection|convenience|non[- ]response/i],
    ["Sample size and margin of error", /sample size|margin of error|confidence|small sample|variance/i]
  ]],
  ["bitool", "How do you work in Power BI or Tableau: data model, measures and visuals?", "Clean model first, then measures, then charts.", [
    ["Connect and clean data, build relationships", /connect|import|power query|relationship|star schema|model|join/i],
    ["Measures and calculated fields", /measure|dax|calculated|aggregat|formula|lod/i],
    ["Visuals, filters and slicers", /visual|chart|filter|slicer|drill|interactive|dashboard/i],
    ["Refresh and sharing", /refresh|publish|share|workspace|schedule|permission|row[- ]level/i]
  ]],
  ["etl", "What is ETL, and how is it different from ELT?", "Extract, transform, load; the order changes where the work happens.", [
    ["Extract, transform and load", /extract|transform|load/i],
    ["ETL transforms before loading", /before (loading|load)|staging|etl/i],
    ["ELT loads raw data first, then transforms in the warehouse", /elt|raw|warehouse|snowflake|bigquery|after loading|dbt/i],
    ["Scheduling and data quality checks", /schedul|airflow|pipeline|quality|validat|monitor|incremental/i]
  ]],
  ["churn", "How would you define and measure customer churn?", "Agree on the definition before computing the number.", [
    ["Define churn, such as customers lost over a period", /define|definition|lost|cancel|stop(ped)? using|inactive|period/i],
    ["The formula and denominator", /rate|percent|%|divided|denominator|customers at (the )?start|formula/i],
    ["Segment by cohort, plan or channel", /segment|cohort|plan|channel|region|tenure/i],
    ["Find drivers and act on them", /driver|reason|survey|predict|retention|campaign|action|feature usage/i]
  ]],
  ["forecast", "How would you build a simple forecast for next month's sales?", "Look at trend and seasonality, then validate on held-out months.", [
    ["Look at trend and seasonality", /trend|season|pattern|history|cycle|holiday/i],
    ["A simple method such as moving average or regression", /moving average|regression|exponential|arima|prophet|baseline|excel forecast/i],
    ["Validate on held-out data", /held[- ]out|test|backtest|validate|mape|rmse|error/i],
    ["State uncertainty and assumptions", /uncertain|interval|assumption|range|scenario|confidence/i]
  ]]
]);

const scientist = rows("technical", "data_scientist", [
  ["kmeans", "How does k-means clustering work, and how do you choose k?", "Assign, update, repeat; the elbow and silhouette help.", [
    ["Assign points to the nearest centroid and update centroids", /centroid|nearest|assign|update|iterat|mean/i],
    ["Needs k up front and is sensitive to scale", /choose k|number of clusters|scale|standardi[sz]|initiali[sz]|local (minimum|optimum)/i],
    ["Elbow method or silhouette score", /elbow|silhouette|inertia|wcss|gap statistic/i],
    ["Limits and alternatives", /spherical|outlier|dbscan|hierarchical|gaussian|non[- ]convex/i]
  ]],
  ["boosting", "How does gradient boosting differ from a random forest?", "Trees built in sequence, each fixing the last one's errors.", [
    ["Boosting builds trees one after another on the errors", /sequential|one after|residual|errors?|mistakes|correct/i],
    ["Random forest trains trees independently and averages", /independent|parallel|bagging|average|vote|random forest/i],
    ["Boosting can overfit and needs tuning", /overfit|learning rate|tune|depth|n_estimators|early stopping/i],
    ["Tools such as XGBoost or LightGBM", /xgboost|lightgbm|catboost|gbm|adaboost/i]
  ]],
  ["roc", "What are ROC curves and AUC, and when is precision-recall a better view?", "Trade-off between true and false positives across thresholds.", [
    ["ROC plots true positive rate against false positive rate", /roc|true positive rate|false positive rate|tpr|fpr|recall/i],
    ["AUC summarises it as one number", /auc|area under|0\.5|1\.0|random/i],
    ["Threshold choice depends on cost", /threshold|cost|trade[- ]?off|business|operating point/i],
    ["Precision-recall for imbalanced data", /precision[- ]recall|imbalanc|rare|positive class/i]
  ]],
  ["tfidf", "How would you build a simple text classifier, such as spam detection?", "Clean text, turn it into numbers, train, evaluate.", [
    ["Clean and tokenise text", /clean|token|stop ?words|lowercase|stem|lemma|preprocess/i],
    ["Turn text into features such as TF-IDF or embeddings", /tf-?idf|bag of words|count vector|embedding|word2vec|vectori[sz]/i],
    ["Train a model such as logistic regression or Naive Bayes", /logistic|naive bayes|svm|classifier|train|transformer|bert/i],
    ["Evaluate with precision and recall on held-out data", /precision|recall|f1|confusion|test set|held[- ]out/i]
  ]],
  ["timeseries", "What is different about validating a model on time series data?", "Never shuffle; train on the past, test on the future.", [
    ["Do not shuffle, keep time order", /shuffle|order|chronolog|sequence|time order/i],
    ["Train on the past, test on later data", /past|future|later|walk[- ]forward|rolling|expanding|backtest/i],
    ["Leakage from future information", /leak|future (information|data)|look[- ]ahead/i],
    ["Trend, seasonality and stationarity", /trend|season|stationar|autocorrelation|lag/i]
  ]],
  ["explain-model", "How would you explain a model's prediction to a non-technical stakeholder?", "Feature importance, a concrete example, and honest limits.", [
    ["Feature importance or SHAP and LIME", /feature importance|shap|lime|coefficient|partial dependence|explainab/i],
    ["Use one concrete example", /example|case|customer|instance|walk through/i],
    ["Plain language and visuals", /plain|simple|visual|chart|analogy|non[- ]technical/i],
    ["State the limits and uncertainty", /limit|uncertain|confidence|caveat|assumption|not causal|correlation/i]
  ]],
  ["eda", "What do you do in exploratory data analysis before modelling?", "Understand the data before you trust any model.", [
    ["Check shape, types and missing values", /shape|types?|missing|null|describe|info|summary/i],
    ["Distributions and outliers", /distribution|histogram|outlier|skew|box plot|boxplot/i],
    ["Relationships and correlations", /correlat|relationship|scatter|heatmap|pairplot|target/i],
    ["Form hypotheses and decide on features", /hypothes|feature|insight|decide|question|domain|plan/i]
  ]],
  ["reproduce", "How do you make your data science work reproducible?", "Someone else should get the same result from the same inputs.", [
    ["Version control for code", /git|version control|commit|repository/i],
    ["Fixed environments and dependencies", /environment|requirements|conda|docker|pin|virtualenv|poetry/i],
    ["Random seeds and data versions", /seed|random state|data version|dvc|snapshot|checksum/i],
    ["Documented notebooks or pipelines and experiment tracking", /document|pipeline|notebook|mlflow|track|readme|script/i]
  ]]
]);

const ml = rows("technical", "ai_ml_engineer", [
  ["attention", "What is self-attention, and why did Transformers replace RNNs for many tasks?", "Every token looks at every other token, in parallel.", [
    ["Each token weighs the others using queries, keys and values", /query|key|value|weigh|attend|attention|softmax/i],
    ["Captures long-range context", /long[- ]range|context|dependenc|distant|whole sequence/i],
    ["Parallel training, unlike RNNs", /parallel|faster|gpu|sequential|rnn|lstm/i],
    ["Costs such as quadratic memory and positional encoding", /quadratic|memory|positional|encoding|length|cost/i]
  ]],
  ["activation", "Why do neural networks need activation functions, and what is the vanishing gradient problem?", "Non-linearity, and gradients that fade in deep networks.", [
    ["Activations add non-linearity", /non[- ]?linear|activation|relu|sigmoid|tanh|linear (layers|model)/i],
    ["Vanishing gradients in deep networks", /vanishing|gradient|saturat|small|deep/i],
    ["ReLU and variants help", /relu|leaky|gelu|swish|residual|skip connection/i],
    ["Initialisation and normalisation", /initiali[sz]|xavier|\bhe init|batch norm|layer norm|clipping|exploding/i]
  ]],
  ["convolution", "How does a convolutional layer work, and what does pooling do?", "Small filters slide across the image sharing weights.", [
    ["Filters or kernels slide over the input", /filter|kernel|slide|window|convolv|feature map/i],
    ["Weight sharing and local patterns", /weight shar|local|translation|edges?|pattern|fewer parameters/i],
    ["Pooling reduces size", /pool|downsampl|max|average|reduce|spatial/i],
    ["Stacked layers learn from simple to complex features", /layers?|hierarchy|edges? to|deeper|complex|stack/i]
  ]],
  ["optimizers", "What is the difference between SGD and Adam?", "Plain steps versus adaptive steps with momentum.", [
    ["SGD updates using the gradient of a mini-batch", /sgd|stochastic|mini-?batch|gradient/i],
    ["Momentum smooths updates", /momentum|velocity|smooth/i],
    ["Adam adapts the learning rate per parameter", /adam|adaptive|per[- ]parameter|rmsprop|moment/i],
    ["Trade-offs: speed versus generalisation, tuning", /generali[sz]|converge|faster|tuning|learning rate|weight decay|schedule/i]
  ]],
  ["augmentation", "What is data augmentation, and when does it help?", "Create realistic variations of existing training data.", [
    ["Create modified copies of training data", /augment|modif|copy|variation|transform|synthetic/i],
    ["Examples such as flips, crops, noise or text edits", /flip|crop|rotate|noise|brightness|synonym|back[- ]translat|mixup|cutmix/i],
    ["Helps against overfitting with limited data", /overfit|small (data|dataset)|generali[sz]|more data|robust/i],
    ["Keep labels valid and only augment training data", /label|valid|test set|only (the )?train|realistic|careful/i]
  ]],
  ["inference", "What is the difference between batch and online inference, and how do you meet a latency target?", "Latency, throughput and cost.", [
    ["Batch inference runs on schedules over many records", /batch|schedule|offline|many records|nightly/i],
    ["Online inference answers a request in real time", /online|real[- ]time|request|api|low latency/i],
    ["Reduce latency with a smaller model, quantisation or caching", /quantiz|distill|prun|smaller|cache|onnx|tensorrt|optimi[sz]/i],
    ["Hardware, batching requests and monitoring p95", /gpu|batching|p95|p99|autoscal|monitor|throughput/i]
  ]],
  ["llmeval", "How would you evaluate an LLM-powered feature and reduce hallucinations?", "A test set, human review and grounding.", [
    ["Build a test set of realistic prompts with expected answers", /test set|golden|eval set|benchmark|examples|dataset/i],
    ["Automatic metrics and human review", /human|rubric|llm[- ]as[- ]a[- ]judge|metric|score|review/i],
    ["Grounding with retrieval and citations", /ground|retriev|rag|cite|citation|source|context/i],
    ["Guardrails and monitoring in production", /guardrail|filter|monitor|feedback|fallback|refus|regression/i]
  ]],
  ["drift", "What is model drift, and how do you detect and handle it?", "The world changes after you deploy.", [
    ["Data drift versus concept drift", /data drift|concept drift|distribution|changes? (over time|in the world)/i],
    ["Monitor inputs and performance", /monitor|metric|accuracy|distribution|dashboard|alert|psi|ks test/i],
    ["Retrain on fresh data", /retrain|refresh|new data|update|schedule|trigger/i],
    ["Shadow deployments, rollback or champion-challenger", /shadow|rollback|champion|challenger|a\/b|canary|version/i]
  ]]
]);

const designer = rows("technical", "ui_ux_designer", [
  ["researchmethods", "What is the difference between qualitative and quantitative research, and when do you use each?", "Why people do things versus how many do them.", [
    ["Qualitative explains why, with interviews and observation", /qualitative|interview|observ|why|motivation|usability test|open[- ]ended/i],
    ["Quantitative measures how many, with surveys and analytics", /quantitative|survey|analytics|numbers|statistic|metrics|large sample/i],
    ["Use qualitative early and quantitative to validate", /early|explor|validate|confirm|combine|mixed|both/i],
    ["Sample size and bias", /sample|five users|bias|recruit|representative|leading question/i]
  ]],
  ["ia", "What is information architecture, and how do you test a navigation structure?", "Group and label content the way users expect.", [
    ["Organising and labelling content", /organi[sz]|structure|label|group|hierarch|navigation|sitemap/i],
    ["Card sorting", /card sort|open sort|closed sort/i],
    ["Tree testing or first-click tests", /tree test|first[- ]click|find(ing)? (a|the)|task|findab/i],
    ["Iterate based on where users get lost", /iterate|lost|confus|analytics|search|bounce|feedback/i]
  ]],
  ["microcopy", "Why does microcopy matter? Give an example of a button or error message you would rewrite.", "Short words at the moment of action.", [
    ["Clear words at the point of action", /clear|button|label|error message|tooltip|empty state|action/i],
    ["Specific and human rather than vague", /specific|vague|plain|human|friendly|jargon|tone/i],
    ["A before and after example", /instead of|rather than|before|after|example|for instance|\"/i],
    ["Helps users recover or decide", /recover|next step|help|fix|confiden|trust|reassur/i]
  ]],
  ["states", "What states should a design cover besides the happy path?", "Empty, loading, error, partial and edge cases.", [
    ["Loading and skeleton states", /loading|skeleton|spinner|progress/i],
    ["Empty states", /empty|no data|first[- ]time|blank/i],
    ["Error and offline states", /error|offline|fail|timeout|retry|permission/i],
    ["Edge cases such as long text, many items or disabled states", /long (text|name)|many items|overflow|disabled|edge case|partial|hover|focus/i]
  ]],
  ["onboarding", "How would you design the first-time experience for a new app?", "Get the user to value quickly.", [
    ["Show value fast and ask for little", /value|quick|fast|minimal|aha|skip|short/i],
    ["Progressive disclosure", /progressive|gradual|just[- ]in[- ]time|contextual|step/i],
    ["Guidance such as tooltips, checklists or templates", /tooltip|checklist|tour|template|sample|guide|empty state/i],
    ["Measure activation and drop-off", /measure|activation|drop[- ]?off|analytics|funnel|test|metric/i]
  ]],
  ["gestalt", "Name some Gestalt principles and how you use them in layouts.", "Proximity, similarity, alignment and so on.", [
    ["Proximity groups related items", /proximity|close|group|near/i],
    ["Similarity and consistency", /similarity|similar|consisten|same style|look alike/i],
    ["Alignment, closure or continuity", /alignment|align|closure|continuity|figure[- ]ground|common region/i],
    ["An example such as a form or a card", /form|card|menu|example|list|dashboard|layout/i]
  ]],
  ["ethics", "What are dark patterns, and how do you avoid them?", "Design that tricks people against their own interests.", [
    ["Deceptive design that manipulates users", /deceptive|trick|manipulat|mislead|against (the )?user|dark pattern/i],
    ["Examples such as hidden costs or hard-to-cancel flows", /hidden|cancel|subscription|confirm ?shaming|countdown|pre-?checked|roach motel|opt[- ]out/i],
    ["Be transparent and give real choices", /transparent|honest|clear|choice|consent|easy to|opt[- ]in/i],
    ["Trust, legal and long-term cost", /trust|legal|regulat|reputation|long[- ]term|ethic/i]
  ]],
  ["inclusive", "What does inclusive design mean beyond accessibility checklists?", "Design for the range of people, not the average one.", [
    ["Consider a wide range of abilities and situations", /range|diverse|situational|temporary|permanent|abilit|disabilit/i],
    ["Language, culture and reading level", /language|culture|local|plain language|reading level|translation|rtl/i],
    ["Devices, bandwidth and context", /device|bandwidth|low[- ]end|older|connection|mobile|offline/i],
    ["Include real users in research", /include|co-?design|real users|research|test with|recruit|feedback/i]
  ]]
]);

const devops = rows("technical", "devops_engineer", [
  ["dns", "What happens when you type a domain name, and how would you troubleshoot a DNS problem?", "Resolver, records, caching, then dig and nslookup.", [
    ["The resolver walks root, TLD and authoritative servers", /resolver|root|tld|authoritative|recursive|name ?server/i],
    ["Record types such as A, CNAME and MX", /\ba\b record|cname|mx|record|aaaa|ns\b/i],
    ["Caching and TTL", /cache|ttl|propagat|stale/i],
    ["Tools such as dig or nslookup", /dig|nslookup|host|ping|traceroute|curl/i]
  ]],
  ["network", "Explain IP addresses, subnets and ports, and how a firewall rule uses them.", "Where, which door, and who may knock.", [
    ["IP addresses identify hosts", /ip address|ipv4|ipv6|host|public|private/i],
    ["Subnets and CIDR", /subnet|cidr|\/24|netmask|network (range|block)/i],
    ["Ports identify services", /port|80|443|22|service|tcp|udp/i],
    ["Firewall rules allow or deny by source, destination and port", /firewall|security group|allow|deny|ingress|egress|rule|acl/i]
  ]],
  ["scripting", "How do you automate repetitive operations with Bash or scripts, and keep them safe?", "Idempotent, logged and tested on a copy.", [
    ["Shell scripts, cron or scheduled jobs", /bash|shell|script|cron|systemd timer|schedule/i],
    ["Make them idempotent and handle errors", /idempoten|set -e|error|exit code|fail|check/i],
    ["Logging and notifications", /log|alert|notify|output|email|slack/i],
    ["Version control, review and testing on a copy", /git|version|review|test|dry[- ]?run|staging|shellcheck/i]
  ]],
  ["backup", "How would you design backups and test that they actually restore?", "A backup you have not restored is a hope.", [
    ["Regular automated backups", /automat|schedule|daily|snapshot|incremental|full/i],
    ["The 3-2-1 idea: copies, media and offsite", /3-2-1|offsite|off[- ]site|another region|separate|copies/i],
    ["Test restores regularly", /restore|test|drill|verify|validate|recover/i],
    ["RPO and RTO, encryption and retention", /rpo|rto|encrypt|retention|policy|immutable/i]
  ]],
  ["slo", "What are SLIs, SLOs and error budgets?", "Measure it, promise it, and spend the slack on change.", [
    ["An SLI is a measured indicator such as latency or availability", /sli|indicator|measure|latency|availability|error rate/i],
    ["An SLO is the target for it", /slo|target|objective|99\.9|99\.5|nines/i],
    ["An error budget is the allowed failure", /error budget|allowed|budget|room for|remaining/i],
    ["Use the budget to balance releases and reliability", /release|freeze|velocity|reliability|prioriti[sz]|trade[- ]?off|sla/i]
  ]],
  ["gitops", "What is GitOps, and how does it change the way you deploy?", "Git as the source of truth for what runs.", [
    ["Desired state stored in Git", /git|source of truth|declarative|desired state|repository/i],
    ["An agent reconciles the cluster to match", /argo|flux|reconcil|sync|pull|agent|controller/i],
    ["Changes go through pull requests and review", /pull request|\bpr\b|review|approval|audit|history/i],
    ["Easy rollback and drift detection", /rollback|revert|drift|audit|consisten|recover/i]
  ]],
  ["imagesize", "How do you make a Docker image smaller and faster to build?", "Fewer layers of stuff, better caching.", [
    ["Small base images such as alpine or distroless", /alpine|slim|distroless|base image|minimal/i],
    ["Multi-stage builds", /multi[- ]stage|build stage|copy --from|builder/i],
    ["Order layers for cache and use .dockerignore", /cache|layer|order|dockerignore|copy package|dependencies first/i],
    ["Do not ship build tools or secrets", /secret|build tools|dev dependencies|remove|clean|apt/i]
  ]],
  ["configmgmt", "What is configuration management, and how do Ansible, Puppet or Chef differ from Terraform?", "Configure what runs on machines versus provision the machines.", [
    ["Configure servers, install and update software", /configur|install|package|software|state of (the )?server|patch/i],
    ["Declarative and idempotent", /declarative|idempoten|repeatable|desired state|playbook|manifest/i],
    ["Terraform provisions infrastructure", /terraform|provision|create (the )?(servers|infrastructure|resources)|cloud resources/i],
    ["Agent versus agentless, and immutable alternatives", /agentless|agent|ssh|pull|push|immutable|golden image|container/i]
  ]]
]);

const cloud = rows("technical", "cloud_engineer", [
  ["elasticity", "What is the difference between scalability and elasticity in the cloud?", "Can grow versus grows and shrinks automatically.", [
    ["Scalability is the ability to handle more load", /scalab|handle more|grow|capacity|load/i],
    ["Elasticity adds and removes resources automatically", /elastic|automatic|shrink|on demand|add and remove|scale (in|out)/i],
    ["Pay only for what you use", /pay|cost|use|waste|bill|idle/i],
    ["An example such as a sale or traffic spike", /spike|sale|peak|event|example|seasonal|black friday/i]
  ]],
  ["multicloud", "What are the pros and cons of a multi-cloud strategy?", "Resilience and leverage versus complexity and cost.", [
    ["Avoid lock-in and improve resilience", /lock[- ]?in|resilien|vendor|negotiat|redundan|outage/i],
    ["Pick the best service for each job", /best (of|service)|capabilit|specialis|choose|feature/i],
    ["Complexity in skills, tooling and security", /complex|skills|tooling|inconsisten|security|operations|governance/i],
    ["Costs such as data egress", /cost|egress|transfer|duplicate|licen[cs]e|overhead/i]
  ]],
  ["cloudwatch", "How do you monitor and alert on cloud resources?", "Metrics, logs and alarms tied to people who can act.", [
    ["Collect metrics such as CPU, memory and latency", /metric|cpu|memory|latency|cloudwatch|azure monitor|stackdriver|prometheus/i],
    ["Centralise logs", /log|centrali[sz]|elk|cloudtrail|loki|splunk|query/i],
    ["Alarms with sensible thresholds and notifications", /alarm|alert|threshold|notify|sns|pagerduty|on-?call/i],
    ["Dashboards and cost anomaly alerts", /dashboard|grafana|cost|anomal|budget|health check/i]
  ]],
  ["migration", "How would you migrate an on-premises application to the cloud?", "Assess, choose a strategy, move in stages, and cut over carefully.", [
    ["Assess and plan dependencies", /assess|inventory|dependenc|plan|discover|audit/i],
    ["Strategy: rehost, replatform or refactor", /rehost|lift and shift|replatform|refactor|retire|retain|6 ?rs?/i],
    ["Migrate in stages with testing", /pilot|phase|stage|test|parallel|incremental/i],
    ["Data transfer, cutover and rollback", /data (transfer|migration)|cutover|rollback|downtime|dms|snowball/i]
  ]],
  ["connectivity", "How can an office or data centre connect to a cloud network privately?", "VPN, dedicated links, peering.", [
    ["Site-to-site VPN over the internet", /vpn|ipsec|site[- ]to[- ]site|tunnel/i],
    ["A dedicated line such as Direct Connect or ExpressRoute", /direct connect|expressroute|interconnect|dedicated|private link/i],
    ["VPC peering or transit gateway between networks", /peering|transit gateway|hub|spoke|vpc to vpc/i],
    ["Trade-offs: cost, bandwidth and latency", /cost|bandwidth|latency|reliab|throughput|setup time/i]
  ]],
  ["iacstate", "In Terraform, what is state and why do teams store it remotely?", "The record of what exists.", [
    ["State maps config to real resources", /state|map|resources|track|record|tfstate/i],
    ["Remote backend such as S3 with locking", /remote|backend|s3|locking|dynamodb|shared|terraform cloud/i],
    ["Avoid conflicts and keep one source of truth", /conflict|concurrent|team|source of truth|corrupt|lock/i],
    ["Protect it because it can hold secrets", /secret|sensitive|encrypt|access|versioning|backup/i]
  ]],
  ["governance", "How do you keep a cloud account organised, secure and affordable as teams grow?", "Accounts, tags, policies and budgets.", [
    ["Separate accounts or subscriptions per environment or team", /account|subscription|organization|separate|landing zone|environment/i],
    ["Tagging for ownership and cost", /tag|label|owner|cost allocation|chargeback/i],
    ["Guardrails with policies", /policy|scp|guardrail|azure policy|compliance|config rules|approved/i],
    ["Budgets, alerts and regular reviews", /budget|alert|review|audit|anomal|cleanup|idle/i]
  ]],
  ["eventdriven", "What is an event-driven design, and which cloud services would you use for it?", "Producers publish events; consumers react independently.", [
    ["Producers publish events and consumers react", /event|publish|subscribe|producer|consumer|trigger|decoupl/i],
    ["Services such as SQS, SNS, EventBridge, Pub/Sub or Kafka", /sqs|sns|eventbridge|pub\/?sub|kafka|event hub|service bus|kinesis/i],
    ["Loose coupling and independent scaling", /loose|coupling|scale|independent|resilien|buffer/i],
    ["Retries, dead letters and ordering", /retry|dead[- ]letter|dlq|order|idempoten|at[- ]least[- ]once|duplicate/i]
  ]]
]);

const security = rows("technical", "cybersecurity_engineer", [
  ["sqli", "How does SQL injection work and how do you stop it?", "User input becomes part of the query; separate code from data.", [
    ["Untrusted input changes the meaning of a query", /input|inject|concatenat|malicious|untrusted|query/i],
    ["Parameterised queries or prepared statements", /parameteri[sz]ed|prepared statement|bind|orm/i],
    ["Validation, least privilege and error hiding", /validat|least privilege|whitelist|allow ?list|error message|stored procedure/i],
    ["Impact, such as data theft or login bypass", /bypass|dump|steal|data|union|drop table|' or 1=1|1=1/i]
  ]],
  ["threatmodel", "What is threat modelling, and how would you do it for a new feature?", "Think like an attacker before you build.", [
    ["Identify assets and data flows", /asset|data flow|diagram|architecture|trust boundar|entry point/i],
    ["Use a framework such as STRIDE", /stride|pasta|attack tree|spoofing|tampering|repudiation|elevation/i],
    ["Rank risks by likelihood and impact", /likelihood|impact|risk|priorit|severity|dread|cvss/i],
    ["Plan mitigations and revisit", /mitigat|control|fix|review|revisit|design change|backlog/i]
  ]],
  ["irlifecycle", "What are the phases of incident response?", "Prepare, detect, contain, eradicate, recover, learn.", [
    ["Preparation and detection", /prepar|detect|identif|monitor|playbook|alert/i],
    ["Containment", /contain|isolat|limit|short[- ]term|segment/i],
    ["Eradication and recovery", /eradicat|remove|recover|restore|rebuild|patch/i],
    ["Lessons learned", /lesson|post[- ]?mortem|review|improv|report|document/i]
  ]],
  ["patching", "How do you decide what to patch first when hundreds of vulnerabilities are reported?", "Risk, not volume.", [
    ["Severity scores such as CVSS", /cvss|severity|critical|high|score/i],
    ["Exploitability and exposure", /exploit|exposed|internet[- ]facing|public|known exploited|kev|epss/i],
    ["Asset importance", /critical asset|business|crown jewels|sensitive|production|importance/i],
    ["Test patches and have a schedule and exceptions", /test|window|schedule|exception|compensating|rollback|track/i]
  ]],
  ["segmentation", "What is network segmentation, and why does it limit damage from an attack?", "Smaller zones with rules between them.", [
    ["Split the network into zones or VLANs", /vlan|zone|segment|subnet|dmz|separate/i],
    ["Rules between zones", /firewall|acl|allow|deny|rule|restrict|control/i],
    ["Limits lateral movement", /lateral|spread|contain|blast radius|isolate|ransomware/i],
    ["Examples such as guest wifi, servers and IoT", /guest|server|iot|printer|database|office|example/i]
  ]],
  ["malware", "What are the main types of malware, and how would you analyse a suspicious file safely?", "Isolate first, then static before dynamic.", [
    ["Types such as virus, worm, trojan, ransomware and spyware", /virus|worm|trojan|ransomware|spyware|rootkit|botnet|keylogger/i],
    ["Analyse in an isolated sandbox or VM", /sandbox|isolat|virtual machine|\bvm\b|air[- ]?gap|snapshot/i],
    ["Static analysis such as hashes and strings", /static|hash|strings|virustotal|signature|pe header/i],
    ["Dynamic analysis of behaviour", /dynamic|behaviou?r|network|process|registry|monitor|wireshark|procmon/i]
  ]],
  ["socialeng", "How do attackers use social engineering, and how do you defend against it?", "People are the target; make the safe action the easy one.", [
    ["Examples such as phishing, vishing or pretexting", /phish|vishing|smishing|pretext|baiting|tailgat|impersonat/i],
    ["Exploits urgency, authority or trust", /urgen|authority|trust|fear|curiosity|pressure|emotion/i],
    ["Awareness training and simulations", /training|awareness|simulat|education|culture|report/i],
    ["Technical controls such as MFA and email filtering", /mfa|filter|spf|dkim|dmarc|verify|callback|process|least privilege/i]
  ]],
  ["zerotrust", "What does zero trust mean?", "Never trust, always verify.", [
    ["Do not trust anything by default, even inside the network", /never trust|always verify|by default|inside|perimeter|assume breach/i],
    ["Verify identity and device for every request", /identity|device|mfa|authenticat|posture|continuous/i],
    ["Least privilege and segmentation", /least privilege|segment|micro-?segment|just[- ]in[- ]time|minimal|access/i],
    ["Monitoring and logging everything", /monitor|log|visibility|analytics|detect|policy/i]
  ]]
]);

export const MORE_ROLE_QUESTIONS = [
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
