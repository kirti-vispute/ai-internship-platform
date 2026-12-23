import type { InterviewQuestion, InterviewType } from "@/lib/data/mock-interview-questions";
import { TARGET_ROLE_PROFILES } from "@/lib/data/role-skill-profiles";

/**
 * Role-specific questions. Keys match TARGET_ROLE_PROFILES in role-skill-profiles.ts.
 * Each row is [id, prompt, tip, [point label, pattern][]]. A point counts as covered
 * when its pattern appears anywhere in the answer, so patterns list the words a
 * decent answer tends to use, not one exact phrase.
 */
export type Row = [id: string, prompt: string, tip: string, points: [label: string, pattern: RegExp][]];

export function rows(type: InterviewType, role: string, items: Row[]): InterviewQuestion[] {
  return items.map(([id, prompt, tip, points]) => ({
    id: `${role}-${id}`,
    type,
    role,
    prompt,
    tip,
    points: points.map(([label, pattern]) => ({ label, pattern }))
  }));
}

const frontend = rows("technical", "frontend_developer", [
  ["box", "How does the CSS box model work, and what does box-sizing: border-box change?", "Name the four layers, then say what border-box does to the width you set.", [
    ["Content, padding, border and margin", /padding|border|margin/i],
    ["border-box counts padding and border inside the width", /border-box|include|inside the (width|size)/i],
    ["Why it makes layouts predictable", /width|height|layout|predictab/i]
  ]],
  ["rerender", "How does React decide to re-render a component, and how would you avoid unnecessary renders?", "Start with what triggers a render, then give one tool and say you would measure first.", [
    ["State or props changes trigger a render", /state|props/i],
    ["memo, useMemo or useCallback", /memo|usememo|usecallback|pure/i],
    ["Keys and reconciliation", /virtual dom|reconcil|\bkeys?\b/i],
    ["Measure before optimising", /profil|measure|devtools/i]
  ]],
  ["scope", "What is the difference between var, let and const, and what is a closure?", "Cover scope and hoisting for the keywords, then explain a closure with a counter or a callback.", [
    ["Function scope versus block scope", /scope|block|function[- ]scoped/i],
    ["Hoisting or the temporal dead zone", /hoist|temporal dead|tdz/i],
    ["const stops reassignment, not mutation", /reassign|immutable|mutate|object/i],
    ["A closure remembers its outer scope", /closure|remember|outer (function|scope)|lexical/i]
  ]],
  ["a11y", "How would you make a web page accessible?", "Go from markup to behaviour: semantics, labels, keyboard, then contrast.", [
    ["Semantic HTML", /semantic|heading|landmark|button/i],
    ["Alt text, labels or ARIA", /\balt\b|label|aria/i],
    ["Keyboard and focus", /keyboard|focus|\btab\b/i],
    ["Colour contrast", /contrast|colou?r/i]
  ]],
  ["perf", "A page loads slowly. How do you find out why, and what do you fix first?", "Measure before changing anything, then go after the biggest cost.", [
    ["Measuring with Lighthouse or DevTools", /lighthouse|devtools|performance tab|web vitals|lcp/i],
    ["Image and bundle size", /image|compress|lazy|bundle|minif/i],
    ["Code splitting, caching or a CDN", /code[- ]split|cache|cdn|defer|async/i],
    ["Render-blocking resources or SSR", /render[- ]blocking|critical|ssr|server[- ]side/i]
  ]],
  ["eventloop", "Explain the JavaScript event loop and where promises and async/await fit in.", "Single thread, then the queues, then show that await does not block the thread.", [
    ["Single thread and the call stack", /single[- ]thread|call stack/i],
    ["Task and microtask queues", /queue|microtask|macrotask|callback/i],
    ["Promises and async/await", /promise|async|await/i],
    ["A non-blocking example", /settimeout|fetch|non[- ]blocking|block/i]
  ]],
  ["rendering", "What is the difference between client-side and server-side rendering, and when would you pick each?", "Say where the HTML is built, then the trade-off for first paint and SEO.", [
    ["Client-side rendering in the browser", /browser|client[- ]side|\bspa\b/i],
    ["Server-side rendering sends ready HTML", /server[- ]side|\bssr\b|html/i],
    ["SEO and first paint", /seo|first paint|initial load|performance/i],
    ["Hydration, Next.js or a trade-off", /next|hydrat|trade-?off|static/i]
  ]]
]);

const backend = rows("technical", "backend_developer", [
  ["endpoint", "Walk me through designing a REST endpoint that creates a user, including validation and errors.", "Method and status code, validation, password handling, then the error cases.", [
    ["POST and a 201 status", /post|201|status code/i],
    ["Input validation", /validat|sanitiz|schema/i],
    ["Hashing the password", /hash|bcrypt|password|secur/i],
    ["Error handling such as 400 or 409", /error|400|409|try|catch|exception/i]
  ]],
  ["auth", "What is the difference between authentication and authorization, and how does JWT-based auth work?", "Define the two words first, then follow a token from login to a protected request.", [
    ["Authentication versus authorization", /authenticat|authoriz/i],
    ["A signed token with header and payload", /jwt|token|sign|header|payload/i],
    ["Expiry, refresh and storage", /expir|refresh|cookie|httponly|storage/i],
    ["Roles and permissions", /role|permission|access/i]
  ]],
  ["index", "What is a database index, and what is the trade-off of adding one?", "Faster reads, slower writes and more space, and index the columns you actually filter on.", [
    ["Faster lookups", /faster|speed|lookup|search|b-?tree/i],
    ["Slower writes and more storage", /write|insert|storage|space|overhead/i],
    ["Index columns used in WHERE or JOIN", /where|column|query|join|filter/i],
    ["Checking with EXPLAIN", /explain|query plan|analy[sz]e|profil/i]
  ]],
  ["slow", "An API endpoint is slow under heavy traffic. How do you investigate and fix it?", "Find the bottleneck before you optimise, then fix the biggest one.", [
    ["Measure to find the bottleneck", /profil|monitor|log|measure|bottleneck/i],
    ["Caching", /cache|redis|memoiz/i],
    ["Queries, indexes, N+1 or pagination", /index|query|n\+1|pagination/i],
    ["Scaling out or moving work async", /scale|load balanc|horizontal|queue|async/i]
  ]],
  ["acid", "Explain database transactions and ACID with an example.", "Use a bank transfer: both updates happen or neither does.", [
    ["Commit and rollback", /transaction|commit|rollback/i],
    ["Atomicity, consistency, isolation, durability", /atomic|consisten|isolation|durab/i],
    ["A concrete example", /transfer|bank|payment|order|money/i],
    ["Concurrency and locking", /concurren|lock|isolation level|dirty read/i]
  ]],
  ["idempotent", "What does idempotent mean for an HTTP method, and why does it matter for APIs?", "Define it, name which methods are idempotent, then tie it to retries.", [
    ["Repeating gives the same result", /same result|repeat|multiple times|idempoten/i],
    ["Which methods are idempotent", /\bget\b|\bput\b|\bdelete\b|\bpost\b/i],
    ["Retries, timeouts or duplicate payments", /retr|duplicate|payment|network|timeout/i],
    ["Idempotency keys", /idempotency key|unique (id|key)|dedup/i]
  ]],
  ["middleware", "What is middleware in Express or a similar framework, and where would you use it?", "It sits between request and response; give auth or logging as the example.", [
    ["Runs between the request and the response", /between|before|request.*response|pipeline|chain/i],
    ["Calling next to continue", /next\(|next function|pass(es)? control/i],
    ["Auth, logging, CORS or parsing", /auth|logging|logger|cors|parser|rate limit/i],
    ["Order matters, plus error handlers", /order|sequence|error[- ]handling middleware/i]
  ]]
]);

const fullstack = rows("technical", "full_stack_developer", [
  ["flow", "Describe how data flows from a button click in the UI to the database and back.", "Follow one request end to end, naming each layer.", [
    ["The UI event and state", /click|event|handler|state|form/i],
    ["The API request", /fetch|axios|api|request|http/i],
    ["Server logic and the database", /server|route|controller|database|query|model/i],
    ["The response updating the UI", /response|json|update|re-?render|display/i]
  ]],
  ["cors", "What is CORS, why does the browser enforce it, and how do you fix a CORS error?", "Same-origin policy first, then the response headers that relax it.", [
    ["Same-origin policy", /same[- ]origin|origin|browser/i],
    ["Access-Control headers", /access-control|header|allow/i],
    ["Configuring the server", /cors|middleware|whitelist|allowed origins/i],
    ["Preflight OPTIONS requests", /preflight|options/i]
  ]],
  ["token", "Where would you store a login token in a web app, and what are the risks of each place?", "Compare httpOnly cookies with localStorage, and mention expiry.", [
    ["httpOnly cookies", /httponly|cookie/i],
    ["localStorage and XSS", /localstorage|xss/i],
    ["CSRF, SameSite or Secure flags", /csrf|samesite|secure/i],
    ["Expiry and refresh", /expir|refresh|rotate/i]
  ]],
  ["structure", "How would you structure a React and Node project so it stays maintainable as it grows?", "Separate concerns and say how you would keep the codebase honest.", [
    ["Separation of concerns", /separat|layer|folder|structure|modul/i],
    ["Reusable components, routes or services", /component|reusable|route|controller|service/i],
    ["Config, env variables and validation", /\benv\b|config|validat|type/i],
    ["Tests, linting or CI", /test|lint|\bci\b|typescript/i]
  ]],
  ["modeling", "How would you model users and their posts in SQL and in MongoDB?", "Show the foreign key on one side and embedding or referencing on the other.", [
    ["Tables and relations versus documents", /table|relation|join|document|collection/i],
    ["Foreign key versus embed or reference", /foreign key|embed|reference|\bref\b|populate/i],
    ["The trade-off between them", /consisten|flexib|schema|query|scale/i],
    ["Concrete fields", /user.*post|post.*user|userid|author/i]
  ]],
  ["deploy", "How do you deploy a full stack app, and what do you check right after?", "Build and host, secrets, database, then a quick health check.", [
    ["Building and hosting", /build|host|vercel|netlify|render|aws|docker|server/i],
    ["Environment variables and secrets", /\benv\b|secret|config/i],
    ["Database connection or migrations", /database|migrat|connection/i],
    ["Monitoring, smoke tests or rollback", /log|monitor|health|rollback|smoke|test/i]
  ]],
  ["optimistic", "After a user submits a form, how do you keep the UI in sync with the server?", "Mention optimistic updates, what happens on failure, and loading states.", [
    ["Optimistic updates", /optimistic|update (the )?ui (first|immediately)/i],
    ["Rolling back on failure", /rollback|revert|undo|fail|error/i],
    ["Refetching or invalidating the cache", /refetch|invalidate|cache|swr|react query|re-?fetch/i],
    ["Loading and error states", /loading|spinner|error state|skeleton/i]
  ]]
]);

const analyst = rows("technical", "data_analyst", [
  ["joins", "What is the difference between INNER JOIN, LEFT JOIN and FULL JOIN?", "Say which rows each keeps, and use two small tables as the example.", [
    ["INNER keeps only matching rows", /inner|only (the )?match|both tables/i],
    ["LEFT keeps every left row, with NULLs", /left|all (rows|records)|null/i],
    ["FULL keeps rows from both sides", /full|outer|all rows from both/i],
    ["An example with tables", /example|customer|order|employee|table/i]
  ]],
  ["cleaning", "How would you clean a messy dataset before analysing it?", "Go in order: missing values, duplicates, types, outliers, and write down what you changed.", [
    ["Missing values", /missing|null|nan|impute|drop/i],
    ["Duplicates", /duplicate|dedup/i],
    ["Data types and formats", /type|format|standardi[sz]|consisten/i],
    ["Outliers", /outlier|anomal|range/i],
    ["Documenting the steps", /document|log|record|reproduc/i]
  ]],
  ["having", "Explain GROUP BY and HAVING, and how HAVING differs from WHERE.", "WHERE filters rows before grouping, HAVING filters groups after.", [
    ["GROUP BY with aggregates", /group by|aggregate|count|sum|avg/i],
    ["WHERE filters rows before grouping", /where.*before|before (grouping|aggregat)|filter(s)? rows/i],
    ["HAVING filters groups after", /having.*after|after (grouping|aggregat)|filter(s)? groups/i],
    ["An example query", /example|customers?|orders?|sales|department/i]
  ]],
  ["drop", "Sales dropped 15% last month. How would you investigate?", "Check the data first, then segment, then compare against earlier periods.", [
    ["Check the metric and data quality", /define|validate|data quality|check the data|tracking/i],
    ["Segment by region, product or channel", /segment|break (it )?down|region|product|channel|cohort/i],
    ["Compare with earlier periods", /compare|previous|seasonal|year over year|yoy|trend/i],
    ["Hypothesis and recommendation", /hypothes|root cause|recommend|action|experiment/i]
  ]],
  ["charts", "Which chart would you use for a trend over time and which for the share of a whole, and why?", "Line for trend, bar for comparison, and be careful with pies.", [
    ["A line chart for trends", /line (chart|graph)|trend/i],
    ["A bar chart for comparison", /\bbar\b/i],
    ["Pie or stacked charts for share", /pie|stacked|share|proportion|percentage/i],
    ["Keeping it clear for the audience", /clear|clutter|axis|label|audience|avoid/i]
  ]],
  ["stats", "What do mean, median and standard deviation tell you, and when is the mean misleading?", "Use income or house prices to show how outliers pull the mean.", [
    ["The mean as the average", /mean|average/i],
    ["The median resists outliers", /median|outlier|skew/i],
    ["Standard deviation as spread", /standard deviation|spread|variab|dispersion/i],
    ["An example such as income", /income|salary|price|example|house/i]
  ]],
  ["present", "How would you present your findings to a non-technical manager?", "Lead with the answer and the decision it supports, not the method.", [
    ["Lead with the key insight", /insight|key (finding|takeaway)|so what|conclusion|recommend/i],
    ["Simple visuals", /chart|visual|dashboard|simple/i],
    ["Business numbers and impact", /impact|number|metric|%|revenue|cost/i],
    ["Next steps and limitations", /next step|action|limitation|caveat|assumption/i]
  ]]
]);

const scientist = rows("technical", "data_scientist", [
  ["overfit", "Explain overfitting, and how you would detect and reduce it.", "Compare training and validation scores, then name two fixes.", [
    ["What overfitting is", /overfit|memori[sz]e|too well|generali[sz]/i],
    ["Spotting it with a validation gap", /validation|test set|gap|train.*test|cross[- ]valid/i],
    ["Regularisation, more data or a simpler model", /regulari[sz]|dropout|more data|simplif|early stopping|prune/i],
    ["A metric or learning curve", /accuracy|loss|curve|variance/i]
  ]],
  ["biasvariance", "What is the bias-variance trade-off?", "Underfitting versus overfitting, and why you cannot minimise both at once.", [
    ["High bias means underfitting", /bias|underfit|too simple/i],
    ["High variance means overfitting", /variance|overfit|too complex|sensitive/i],
    ["Balancing the two", /trade[- ]?off|balance|sweet spot|complexity/i],
    ["An example model", /linear|tree|knn|deep|example|polynomial/i]
  ]],
  ["imbalance", "How do you handle an imbalanced dataset, and which metrics would you report?", "Accuracy misleads here; name precision, recall and one resampling method.", [
    ["Precision, recall, F1 or AUC", /precision|recall|f1|auc|roc|accuracy (is )?misleading/i],
    ["Resampling", /oversampl|undersampl|smote|resampl/i],
    ["Class weights", /class weight|cost[- ]sensitive|weighted/i],
    ["Stratified splits or threshold tuning", /stratif|threshold|cross[- ]valid/i]
  ]],
  ["pvalue", "Explain a p-value, and what a 95% confidence interval means.", "Do not say it is the probability the hypothesis is true.", [
    ["A probability assuming the null hypothesis", /null hypothesis|probability|p[- ]value/i],
    ["A significance threshold such as 0.05", /0\.05|significan|reject/i],
    ["A confidence interval as a plausible range", /confidence interval|range|plausible|interval/i],
    ["A common misreading", /misinterpret|sample size|practical significance|not (the )?probability/i]
  ]],
  ["lifecycle", "Walk me through a machine learning project from raw data to a deployed model.", "Data first, then split, train, evaluate and monitor.", [
    ["Exploring and cleaning the data", /eda|explor|clean|preprocess|feature/i],
    ["Splitting and training", /split|train|validat|cross/i],
    ["Evaluating with the right metric", /metric|evaluate|accuracy|rmse|f1/i],
    ["Deploying and monitoring", /deploy|monitor|drift|api|retrain/i]
  ]],
  ["supervised", "What is the difference between supervised and unsupervised learning? Give an example of each.", "Labels or no labels, then a concrete task for each.", [
    ["Supervised learning uses labels", /label|target|supervised/i],
    ["Unsupervised finds structure without labels", /unsupervised|no labels|cluster|pattern/i],
    ["A supervised example", /regression|classification|spam|price|predict/i],
    ["An unsupervised example", /k-?means|clustering|segment|pca|dimension/i]
  ]],
  ["simple", "How would you decide between logistic regression and a complex model like gradient boosting?", "Start from a baseline, then justify extra complexity with evidence.", [
    ["Baseline and interpretability", /baseline|interpret|explain|simple/i],
    ["Performance and data size", /performance|accuracy|data size|complex|non-?linear/i],
    ["Latency, cost and maintenance", /latency|cost|maintain|deploy|training time/i],
    ["Comparing with cross-validation", /cross[- ]valid|validation|compare|metric/i]
  ]]
]);

const ml = rows("technical", "ai_ml_engineer", [
  ["gradient", "Explain how gradient descent works and what the learning rate does.", "Loss, gradient, step; then what happens if the step is too big or too small.", [
    ["Minimising a loss using the gradient", /loss|minimi[sz]e|gradient|slope|derivative/i],
    ["Updating weights step by step", /step|update|weights|parameters|iterat/i],
    ["Learning rate too large or too small", /learning rate|too (large|big|small)|diverge|slow/i],
    ["Variants such as SGD or Adam", /sgd|batch|mini-?batch|adam|momentum/i]
  ]],
  ["backprop", "What is backpropagation, in plain words?", "Forward pass, measure the error, then push gradients back through each layer.", [
    ["A forward pass and a loss", /forward|prediction|loss|error/i],
    ["The chain rule for gradients", /chain rule|gradient|derivative/i],
    ["Updating the weights", /update|adjust|weights|optimi[sz]er/i],
    ["Going backward through layers", /backward|layer|propagat/i]
  ]],
  ["architectures", "How do CNNs, RNNs and Transformers differ, and where would you use each?", "Match each architecture to the shape of its data.", [
    ["CNNs for images", /cnn|convolution|image|spatial|filter/i],
    ["RNNs or LSTMs for sequences", /rnn|lstm|sequence|time series|recurrent/i],
    ["Transformers use attention", /transformer|attention|parallel|self-attention|bert|gpt/i],
    ["Use cases such as vision, text or speech", /vision|text|nlp|translation|speech|forecast/i]
  ]],
  ["metrics", "How do you evaluate a classification model beyond accuracy?", "Precision and recall, the confusion matrix, then the business cost of each error.", [
    ["Precision and recall", /precision|recall/i],
    ["F1 or ROC-AUC", /f1|roc|auc/i],
    ["The confusion matrix", /confusion matrix|false (positive|negative)/i],
    ["Thresholds and business cost", /threshold|cost|imbalanc|business/i]
  ]],
  ["transfer", "What is transfer learning, and when would you use it?", "A pretrained model, what you freeze or fine-tune, and why it helps with little data.", [
    ["Starting from a pretrained model", /pre-?trained|existing model|imagenet|bert/i],
    ["Fine-tuning or freezing layers", /fine[- ]?tun|freeze|last layer|feature extract/i],
    ["Helps with small datasets", /small (data|dataset)|less data|save|time|compute/i],
    ["An example", /image|text|classification|resnet|vgg|huggingface/i]
  ]],
  ["production", "How would you take a trained model into production and keep it working?", "Serve it, version it, watch it, retrain it.", [
    ["Serving through an API", /\bapi\b|serve|endpoint|flask|fastapi|docker/i],
    ["Versioning and reproducibility", /version|reproduc|pipeline|mlflow|container/i],
    ["Monitoring for drift", /monitor|drift|degrad|log|alert/i],
    ["Retraining and A/B tests", /retrain|feedback|new data|ab test|a\/b/i]
  ]],
  ["leakage", "What is data leakage, and how can it quietly ruin a model?", "Test information leaking into training; the tell-tale is results that are too good.", [
    ["Information from test or future data leaks in", /leak|information from (the )?(test|future)|shouldn.t have/i],
    ["An example such as scaling before the split", /scaling before split|future|target|duplicate|normali[sz]e before/i],
    ["Splitting first and using pipelines", /split (first|before)|train[- ]test split|pipeline/i],
    ["Symptoms such as unrealistically high scores", /too good|unrealistic|high (accuracy|score)|fails in production/i]
  ]]
]);

const designer = rows("technical", "ui_ux_designer", [
  ["process", "Walk me through your design process, from a vague brief to a final design.", "Research, define, explore, test, hand off. Say where users show up.", [
    ["Research and understanding the problem", /research|interview|user|understand|brief|problem/i],
    ["Defining and exploring ideas", /define|persona|ideat|sketch|wireframe/i],
    ["Prototyping and testing", /prototype|usability|test|feedback|iterate/i],
    ["Handoff and measuring results", /handoff|hand[- ]off|develop|metric|launch|measure/i]
  ]],
  ["usability", "How do you run a usability test, and what do you do with the results?", "Real tasks, quiet observation, then prioritise by severity.", [
    ["Tasks and participants", /task|participant|5 users|recruit|scenario/i],
    ["Observing and thinking aloud", /observe|think(ing)?[- ]aloud|watch(ing)? (them|how|the user)|take notes/i],
    ["Finding patterns and severity", /pattern|severity|priorit|issue/i],
    ["Iterating and re-testing", /iterate|redesign|fix|improve|re-?test/i]
  ]],
  ["hierarchy", "What is visual hierarchy, and how do you create it?", "Say what you want people to see first, then the tools that make it so.", [
    ["Guiding attention", /attention|eye|focus|importance|guide/i],
    ["Size, weight and contrast", /size|weight|contrast|color|typography|bold/i],
    ["Spacing, alignment and grouping", /space|spacing|white ?space|alignment|grid|proximity/i],
    ["An example such as a call to action", /button|heading|call to action|cta|example|landing/i]
  ]],
  ["a11y", "How do you make a design accessible?", "Contrast, not relying on colour, keyboard and screen readers, and sizes.", [
    ["Colour contrast and WCAG", /contrast|wcag/i],
    ["Not relying on colour alone", /colou?r alone|not (just|only) colou?r|icon|label|text alternative/i],
    ["Keyboard, focus and screen readers", /keyboard|focus|screen reader|alt text|aria/i],
    ["Touch targets and readable text", /touch target|44|font size|scalable|readab/i]
  ]],
  ["handoff", "A developer says your design is hard to build. How do you respond?", "Understand the constraint, offer options, protect the user's goal.", [
    ["Listening and understanding the constraint", /listen|understand|why|constraint|ask/i],
    ["Collaborating on a trade-off", /collaborat|compromis|trade[- ]?off|alternative|together/i],
    ["Protecting the user goal", /user (need|goal|experience)|priorit|core/i],
    ["Design systems and clear specs", /design system|component|handoff|spec|reuse|prototype/i]
  ]],
  ["system", "What is a design system, and why would a team use one?", "Components and tokens that keep a product consistent and faster to build.", [
    ["Reusable components and tokens", /component|token|pattern|library|reusable|style guide/i],
    ["Consistency", /consisten|brand|cohesive|uniform/i],
    ["Speed and collaboration", /faster|speed|efficien|collaborat|handoff|scale/i],
    ["Documentation and upkeep", /document|maintain|version|governance|update/i]
  ]],
  ["disagree", "Two stakeholders want different designs. How do you decide?", "Bring evidence, test both, and keep everyone in the loop.", [
    ["Tying the choice to goals and data", /data|research|user|goal|metric|evidence/i],
    ["A/B testing or prototype testing", /a\/b|test|prototype|experiment/i],
    ["Involving and aligning stakeholders", /listen|align|stakeholder|workshop|present|explain/i],
    ["Deciding, shipping and iterating", /decid|iterate|ship|measure|revisit/i]
  ]]
]);

const devops = rows("technical", "devops_engineer", [
  ["cicd", "Explain a CI/CD pipeline and what each stage does.", "Commit triggers build and test; passing builds get released.", [
    ["Building, testing and linting", /build|test|lint|continuous integration|\bci\b/i],
    ["Deploying and releasing", /deploy|release|continuous (delivery|deployment)|\bcd\b/i],
    ["Triggers and automation", /commit|push|pull request|trigger|automat/i],
    ["Tools such as GitHub Actions or Jenkins", /github actions|jenkins|gitlab|circleci|pipeline/i]
  ]],
  ["docker", "What is the difference between a Docker image and a container?", "An image is the template; a container is a running instance of it.", [
    ["An image is a read-only template", /image|template|read[- ]only|blueprint|layers/i],
    ["A container is a running instance", /container|running|instance|process/i],
    ["Dockerfile, build and registry", /dockerfile|build|registry|docker hub|pull/i],
    ["Isolation and portability", /isolat|portab|same environment|works on my machine|lightweight/i]
  ]],
  ["k8s", "What does Kubernetes do, and what are pods, deployments and services?", "Orchestration first, then the three objects in order.", [
    ["Orchestrating containers at scale", /orchestrat|scale|manage containers|cluster/i],
    ["Pods as the smallest unit", /\bpods?\b/i],
    ["Deployments, replicas and rolling updates", /deployment|replica|rolling|rollback/i],
    ["Services for networking", /service|load balanc|expose|ingress|network/i]
  ]],
  ["outage", "Production is down. What are your first steps?", "Communicate, check what changed, read the signals, and only then dig for the root cause.", [
    ["Confirming and communicating", /confirm|communicat|alert|incident|status|notify/i],
    ["Checking recent changes or rolling back", /recent (change|deploy)|rollback|revert|deploy/i],
    ["Logs and metrics", /log|metric|monitor|dashboard|cpu|memory/i],
    ["A root cause review afterwards", /root cause|postmortem|post-?mortem|blameless|prevent/i]
  ]],
  ["iac", "What is Infrastructure as Code, and why use Terraform or a similar tool?", "Infrastructure described in files you can review and repeat.", [
    ["Defining infrastructure in code", /code|declarative|files|template|version control/i],
    ["Repeatable and consistent environments", /repeat|reproduc|consisten|same|drift/i],
    ["Review and version history", /git|review|version|history|rollback/i],
    ["Tools such as Terraform or Ansible", /terraform|ansible|cloudformation|pulumi|state/i]
  ]],
  ["observability", "How do you monitor a service? What is the difference between metrics, logs and traces?", "Numbers over time, events, and the path of one request.", [
    ["Metrics as numbers over time", /metric|prometheus|cpu|latency|numbers|time series/i],
    ["Logs as events", /\blogs?\b|event|error message|elk|loki/i],
    ["Traces following a request", /trace|distributed|request (path|flow)|jaeger|opentelemetry/i],
    ["Alerts and SLOs", /alert|slo|sla|threshold|on-?call|grafana/i]
  ]],
  ["deploy", "What is a blue-green or canary deployment, and why use one?", "Release to a small slice first, watch it, and keep a fast way back.", [
    ["Two environments or a gradual rollout", /blue[- ]green|canary|two environments|gradual|small percent/i],
    ["Lower risk and downtime", /risk|downtime|zero[- ]downtime|safe|impact/i],
    ["Rolling back by switching traffic", /rollback|switch|revert|traffic/i],
    ["Watching metrics and health checks", /monitor|metric|error rate|health check/i]
  ]]
]);

const cloud = rows("technical", "cloud_engineer", [
  ["models", "What is the difference between IaaS, PaaS and SaaS? Give an example of each.", "The higher you go, the less you manage yourself.", [
    ["IaaS such as virtual machines", /iaas|ec2|virtual machine|compute|infrastructure/i],
    ["PaaS such as App Engine or Heroku", /paas|app engine|heroku|elastic beanstalk|platform/i],
    ["SaaS such as Gmail or Salesforce", /saas|gmail|salesforce|office 365|software/i],
    ["Who manages what", /manage|responsib|control|you (manage|handle)/i]
  ]],
  ["ha", "How would you design a highly available web application in the cloud?", "No single point of failure at any layer.", [
    ["Multiple availability zones or regions", /multi[- ]az|availability zone|multiple (zones|regions)|region/i],
    ["A load balancer", /load balanc|elb|alb|traffic/i],
    ["Auto scaling", /auto ?scal|scale (out|up)|scaling group/i],
    ["Database replicas, backups or failover", /replica|backup|failover|rds|managed database/i]
  ]],
  ["iam", "What is IAM, and what does the principle of least privilege mean?", "Give each identity only the access it needs, and prefer roles to long-lived keys.", [
    ["Identities, roles and policies", /iam|identity|users?|roles?|policies|permissions/i],
    ["Least privilege", /least privilege|only (the )?(permissions|access)|minimum/i],
    ["Roles, MFA and rotating keys", /role|mfa|rotate|temporary credential|access key/i],
    ["Auditing access", /audit|cloudtrail|review|log/i]
  ]],
  ["cost", "How do you reduce cloud costs without hurting reliability?", "Right-size first, then pricing models, then clean-up and budgets.", [
    ["Right-sizing and removing idle resources", /right[- ]?siz|unused|idle|over[- ]provision/i],
    ["Reserved, spot or savings plans", /reserved|spot|savings plan|on[- ]demand/i],
    ["Storage tiers and clean-up", /storage tier|lifecycle|delete|snapshot|s3|archive/i],
    ["Budgets, tags and alerts", /budget|\btag|cost explorer|alert|monitor/i]
  ]],
  ["vpc", "What is the difference between public and private subnets in a VPC?", "Routes to the internet gateway make a subnet public; databases belong in private ones.", [
    ["Public subnets route to an internet gateway", /internet gateway|public subnet|public ip|route/i],
    ["Private subnets have no direct internet", /private subnet|no direct|\bnat\b|internal/i],
    ["Security groups and network ACLs", /security group|nacl|firewall|ingress|egress/i],
    ["Example placement", /database|web server|bastion|load balancer/i]
  ]],
  ["serverless", "What is serverless computing, and when is it a poor fit?", "Pay per invocation and no servers to manage; watch cold starts and long jobs.", [
    ["No servers to manage, pay per use", /serverless|lambda|no servers?|pay (per|for)|function/i],
    ["Event-driven automatic scaling", /event|trigger|scale automatically|auto[- ]scal/i],
    ["Cold starts, timeouts or lock-in", /cold start|timeout|limit|vendor lock/i],
    ["A poor fit such as long-running work", /long[- ]running|steady|predictable|stateful|high throughput/i]
  ]],
  ["dr", "How do backups and disaster recovery differ? What are RTO and RPO?", "RTO is how long you can be down; RPO is how much data you can lose.", [
    ["Backups as restorable copies", /backup|copy|snapshot|restore/i],
    ["Disaster recovery as failing over a whole site", /disaster recovery|failover|secondary region|standby/i],
    ["RTO as recovery time", /\brto\b|recovery time|how long/i],
    ["RPO as acceptable data loss", /\brpo\b|recovery point|data loss|how much data/i]
  ]]
]);

const security = rows("technical", "cybersecurity_engineer", [
  ["owasp", "What is the OWASP Top 10? Walk through one vulnerability, such as SQL injection, and its fix.", "Describe the attack in one sentence, then the specific defence.", [
    ["The OWASP list of common web risks", /owasp|top 10|common (web )?vulnerabilit/i],
    ["How SQL injection works", /sql injection|injection|malicious (input|query)|user input/i],
    ["Parameterised queries and validation", /parameteri[sz]ed|prepared statement|sanitiz|validat|orm|escape/i],
    ["Other examples such as XSS or CSRF", /xss|csrf|broken access|authentication|misconfig/i]
  ]],
  ["crypto", "What is the difference between symmetric and asymmetric encryption, and where is each used?", "One shared key versus a key pair, and how TLS uses both.", [
    ["Symmetric uses one shared key", /symmetric|same key|one key|aes/i],
    ["Asymmetric uses a key pair", /asymmetric|public key|private key|rsa|key pair/i],
    ["TLS and key exchange", /tls|https|hybrid|key exchange|handshake/i],
    ["Signatures and hashing", /signature|hash|integrity|sha/i]
  ]],
  ["phishing", "Walk me through how you would respond to a phishing incident.", "Contain, investigate, recover, then learn from it.", [
    ["Identifying and containing", /identify|contain|isolate|report|disable/i],
    ["Investigating the scope", /investigat|scope|logs|affected|headers/i],
    ["Resetting and recovering", /reset|remove|recover|block|eradicat/i],
    ["Lessons and awareness training", /lesson|training|awareness|prevent|post[- ]incident/i]
  ]],
  ["vapt", "What is the difference between a vulnerability assessment and a penetration test?", "One finds and lists weaknesses, the other tries to exploit them, with permission.", [
    ["Assessment finds and lists weaknesses", /scan|identify|list|assess|find/i],
    ["Pentest exploits them", /exploit|simulate|attack|manual|prove/i],
    ["Scope and authorisation", /scope|authori[sz]|permission|rules of engagement|legal/i],
    ["Reporting and remediation", /report|remediat|prioriti[sz]|fix|severity|cvss/i]
  ]],
  ["ids", "How does a firewall differ from an IDS and an IPS?", "Filter, detect, prevent.", [
    ["A firewall filters traffic by rules", /firewall|allow|block|rules|filter/i],
    ["An IDS detects and alerts", /\bids\b|detect|alert|monitor/i],
    ["An IPS blocks inline", /\bips\b|prevent|inline|drop/i],
    ["Signature or anomaly detection", /network|host|signature|anomaly|snort|layer/i]
  ]],
  ["mfa", "What is multi-factor authentication, and how can it still be bypassed?", "Name the factor types, then one attack and its fix.", [
    ["Something you know, have or are", /factor|something you (know|have|are)|password|otp|token|biometric/i],
    ["Why it helps against stolen passwords", /stolen password|credential|extra|second/i],
    ["Bypasses such as phishing or push fatigue", /phishing|sim swap|fatigue|push|man[- ]in|session hijack/i],
    ["Hardware keys and number matching", /hardware key|fido|webauthn|number matching|conditional/i]
  ]],
  ["cia", "What is the CIA triad? Give an example for each part.", "Confidentiality, integrity, availability, each with a real case.", [
    ["Confidentiality", /confidential|privacy|encrypt|access control/i],
    ["Integrity", /integrity|tamper|hash|unauthori[sz]ed change|checksum/i],
    ["Availability", /availab|uptime|ddos|redundan|backup/i],
    ["A concrete example", /example|bank|hospital|patient|website/i]
  ]]
]);

// One behavioral scenario per role; the generic STAR questions fill the rest of the set.
const STAR_POINTS: [string, RegExp][] = [
  ["The situation or context", /\b(when|while|during|once|last (year|semester|summer)|at (my|the)|in (my|the) (project|team|class|college|internship))\b/i],
  ["Your own task or goal", /\b(my (role|task|goal|responsibility|job)|i was (responsible|asked|supposed|assigned)|i (needed|had) to|the goal was|deadline)\b/i],
  ["What you specifically did", /\bi (decided|built|created|wrote|led|organi[sz]ed|talked|spoke|asked|started|set up|fixed|proposed|worked|reached out|suggested|divided|planned|learn(ed|t)|practi[sc]ed|debugged|tested)\b/i],
  ["The result or what you learned", /\b(result|outcome|as a result|in the end|finally|ended up|improved|reduced|increased|delivered|resolved|saved|learn(ed|t)|lesson|\d+ ?%)\b/i]
];

const scenarios: [role: string, prompt: string, tip: string][] = [
  ["frontend_developer", "Tell me about a time you fixed a UI bug that was hard to reproduce.", "Explain how you narrowed it down, and what stops it coming back."],
  ["backend_developer", "Tell me about a time you debugged a problem with an API or a database.", "Show the clues you followed, not just the final fix."],
  ["full_stack_developer", "Tell me about a time you built a feature end to end, from the screen to the database.", "Say which layer was hardest and how you tested the whole path."],
  ["data_analyst", "Tell me about a time your analysis changed a decision, or the data turned out messier than expected.", "Name the decision and the number that moved it."],
  ["data_scientist", "Tell me about a time a model or analysis did not perform the way you expected.", "Say what you checked first and how you knew it was fixed."],
  ["ai_ml_engineer", "Tell me about a time you improved a model's performance.", "Give the starting metric, what you changed, and the metric after."],
  ["ui_ux_designer", "Tell me about a time you changed a design because of user feedback.", "Quote what users said and show what you changed in response."],
  ["devops_engineer", "Tell me about a time you automated something that used to be done by hand.", "Say how much time or risk it saved."],
  ["cloud_engineer", "Tell me about a time you had to learn a new cloud service quickly.", "Mention how you practised, not just what you read."],
  ["cybersecurity_engineer", "Tell me about a time you found a security weakness, and what you did about it.", "Show that you reported it responsibly and followed it to a fix."]
];

const star = STAR_POINTS.map(([label, pattern]) => ({ label, pattern }));

const scenarioQuestions: InterviewQuestion[] = scenarios.map(([role, prompt, tip]) => ({
  id: `${role}-scenario`,
  type: "behavioral",
  role,
  prompt,
  tip,
  points: star
}));

const SKILL_CASE: Record<string, string> = {
  javascript: "JavaScript", typescript: "TypeScript", mongodb: "MongoDB", postgresql: "PostgreSQL", sql: "SQL", html: "HTML", css: "CSS",
  aws: "AWS", gcp: "GCP", "ci/cd": "CI/CD", numpy: "NumPy", tensorflow: "TensorFlow", pytorch: "PyTorch", "scikit-learn": "scikit-learn",
  "power bi": "Power BI", "github actions": "GitHub Actions", "tailwind css": "Tailwind CSS", "ui design": "UI design", "ux research": "UX research",
  "api design": "API design", "adobe xd": "Adobe XD", siem: "SIEM", opencv: "OpenCV", wireshark: "Wireshark"
};

/** Skill names are stored lowercase; show them the way a person would write them in a question. */
const display = (skill: string) =>
  SKILL_CASE[skill] ?? skill.split(" ").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");

const skillPattern = (skills: string[]) =>
  new RegExp(skills.map((skill) => skill.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")).join("|"), "i");

// HR and skill-story questions are built from each role's skill profile, so they stay in step with the skill-gap tool.
const profileQuestions: InterviewQuestion[] = Object.entries(TARGET_ROLE_PROFILES).flatMap(([role, profile]) => {
  const core = profile.coreSkills;
  const named = skillPattern([...core, ...profile.secondarySkills]);
  return [
    {
      id: `${role}-why-role`,
      type: "hr" as const,
      role,
      prompt: `Why are you aiming for the ${profile.label} role, and what have you done so far to prepare?`,
      tip: "Name one skill from the role, then the project, course or practice that proves you are working on it.",
      points: [
        { label: "Why this role interests you", pattern: /\b(interest|excited|passion|enjoy|love|fascinat|curious|drawn|inspir|problem|impact)\b/i },
        { label: "A skill the role relies on", pattern: named },
        { label: "Projects, courses or practice", pattern: /\b(project|course|certif|practi[sc]|built|internship|tutorial|bootcamp|hackathon|open source|portfolio)\b/i }
      ]
    },
    {
      id: `${role}-strengths`,
      type: "hr" as const,
      role,
      prompt: `Which skills for a ${profile.label} are you strongest in, and which are you still building?`,
      tip: "Be specific and honest, then say what you are doing about the gap.",
      points: [
        { label: "A strong skill, named", pattern: named },
        { label: "Evidence such as a project", pattern: /\b(project|built|used|worked|example|for instance|internship|assignment)\b/i },
        { label: "An honest gap", pattern: /\b(still|learning|building|weak|improv|not (yet|as)|gap|less (confident|experience)|working on)\b/i },
        { label: "A plan to close it", pattern: /\b(plan|course|practi[sc]e|project|schedule|next|will|daily|weekly|mentor)\b/i }
      ]
    },
    {
      id: `${role}-skill-story`,
      type: "behavioral" as const,
      role,
      prompt: `Tell me about a time you used ${display(core[0])} and ${display(core[1])} together to build or fix something real.`,
      tip: "Say what was broken or missing, what you did with each tool, and how you knew it worked.",
      points: [...star, { label: `Naming ${display(core[0])} or ${display(core[1])}`, pattern: skillPattern(core.slice(0, 2)) }]
    },
    {
      id: `${role}-week`,
      type: "hr" as const,
      role,
      prompt: `What do you think a typical week looks like on the ${profile.label} team, and which part would you enjoy most?`,
      tip: "Show you know the real work, not just the title, and say which part suits you.",
      points: [
        { label: "A realistic picture of the work", pattern: /\b(build|design|analy[sz]e|review|meeting|test|deploy|debug|collaborat|stand-?up|sprint|ship|research|monitor|ticket|data|code)\b/i },
        { label: "A part you would enjoy, and why", pattern: /\b(enjoy|love|excited|look forward|interest|favou?rite|rewarding|satisf|fun)\b/i },
        { label: "Working with other people", pattern: /\b(team|collaborat|mentor|stakeholder|pair|feedback|designers?|engineers?|manager)\b/i }
      ]
    },
    {
      id: `${role}-learning-now`,
      type: "hr" as const,
      role,
      prompt: `Which tool or skill for the ${profile.label} role are you learning right now, and how are you learning it?`,
      tip: "Name one thing, how you practise it, and what you can already do with it.",
      points: [
        { label: "A specific skill or tool", pattern: named },
        { label: "How you are learning it", pattern: /\b(course|tutorial|docs|documentation|project|practi[sc]e|read|watch|build|mentor|video|exercise|leetcode|kaggle)\b/i },
        { label: "Progress so far or a next goal", pattern: /\b(so far|finished|completed|built|can now|next|goal|plan|started|currently)\b/i }
      ]
    },
    {
      id: `${role}-three-years`,
      type: "hr" as const,
      role,
      prompt: `Where do you want your ${profile.label} career to be in three years?`,
      tip: "Talk about skills and responsibility, and link the first step to this internship.",
      points: [
        { label: "Skills you want to build", pattern: /\b(skill|learn|master|expert|deep|strong|technolog|specializ|domain)\b/i },
        { label: "The kind of work or responsibility", pattern: /\b(lead|own|responsib|role|senior|mentor|manage|ownership|architect|ship)\b/i },
        { label: "How this internship helps", pattern: /\b(internship|this role|this company|foundation|first step|experience|start)\b/i }
      ]
    },
    {
      id: `${role}-first-month`,
      type: "hr" as const,
      role,
      prompt: `What would you want to achieve in your first month on the ${profile.label} team?`,
      tip: "Learning the setup, one small delivery, and asking for feedback is a strong shape.",
      points: [
        { label: "Learning the tools, codebase or process", pattern: /\b(learn|understand|onboard|set ?up|tools?|codebase|process|workflow|documentation|ramp)\b/i },
        { label: "A small, concrete deliverable", pattern: /\b(deliver|ship|task|ticket|small|first (feature|task|bug)|contribute|fix|complete)\b/i },
        { label: "Asking for feedback or a mentor", pattern: /\b(feedback|mentor|ask|questions?|review|buddy|check in)\b/i }
      ]
    },
    {
      id: `${role}-keep-up`,
      type: "hr" as const,
      role,
      prompt: `How do you keep up with new developments in ${profile.label} work?`,
      tip: "Name real sources, then show you turn what you read into something you try.",
      points: [
        { label: "Where you learn from", pattern: /\b(blog|newsletter|docs|documentation|podcast|youtube|community|github|conference|twitter|reddit|course|paper|forum)\b/i },
        { label: "Trying things yourself", pattern: /\b(project|build|try|experiment|practi[sc]e|side project|prototype|hands[- ]on)\b/i },
        { label: "Applying or sharing it", pattern: /\b(apply|use (it|them)|share|teach|discuss|write|team|portfolio|notes)\b/i }
      ]
    },
    {
      id: `${role}-stuck`,
      type: "behavioral" as const,
      role,
      prompt: `Tell me about a time you got stuck while working with ${display(core[2])}, and how you got unstuck.`,
      tip: "Show how you narrowed the problem down and when you asked for help.",
      points: [...star, { label: `Naming ${display(core[2])}`, pattern: skillPattern([core[2]]) }]
    },
    {
      id: `${role}-explain`,
      type: "behavioral" as const,
      role,
      prompt: `Tell me about a time you had to explain something about ${display(core[0])} to someone who had never used it.`,
      tip: "Describe the analogy or example you used and how you checked they understood.",
      points: star
    },
    {
      id: `${role}-tradeoff`,
      type: "behavioral" as const,
      role,
      prompt: `Tell me about a time you had to choose between two approaches in your ${profile.label} work. How did you decide?`,
      tip: "Name both options, the criteria you used, and what you would do differently.",
      points: star
    },
    {
      id: `${role}-review`,
      type: "behavioral" as const,
      role,
      prompt: `Tell me about a time someone reviewed your ${display(core[0])} work and you had to change it.`,
      tip: "Quote the feedback briefly, then spend the time on what you changed and learned.",
      points: star
    },
    {
      id: `${role}-balance`,
      type: "behavioral" as const,
      role,
      prompt: `Tell me about a time you had to balance quality against a deadline on a project that used ${display(profile.secondarySkills[0])}.`,
      tip: "Say what you cut or deferred, and how you made sure the important part was still solid.",
      points: star
    }
  ];
});

export const ROLE_QUESTIONS: InterviewQuestion[] = [
  ...profileQuestions,
  ...frontend,
  ...backend,
  ...fullstack,
  ...analyst,
  ...scientist,
  ...ml,
  ...designer,
  ...devops,
  ...cloud,
  ...security,
  ...scenarioQuestions
];
