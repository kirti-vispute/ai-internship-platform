/**
 * Decides which found posts fit what the intern wants, and puts the best first.
 *
 * shortcut: word rules, not understanding; extend the lists if off-target posts still get through.
 */
const JUNIOR = /\b(intern(s|ship|ships)?|freshers?|trainees?|entry[- ]level|graduates?|junior)\b/;
const SENIOR = /\bexperienced\b|\b([2-9]|1\d)\s*(\+|[-–]\s*\d+)\s*(years?|yrs?)\b/;
// Someone asking for work, not offering it.
const SEEKER = /\bopen\s*to\s*work\b|#opentowork\b|\bi(\s+am|['’]m)\s+(actively\s+|currently\s+)?(looking|seeking|searching)\s+for\b/;
// An advert for paid training dressed up as a job.
const COURSE = /\b(registration|course|training)\s+fees?\b|\benrol+\s+now\b|\bbootcamp\b|\bwebinar\b|\bfree\s+internship\b|\binternship\W+free\b/;
const HIRING = /\b(hiring|vacancy|vacancies|openings?|apply|join (our|the|us)|send your (resume|cv))\b/;

const PLACES = {
  Remote: /\bremote\b|\bwork from home\b|\bwfh\b/,
  Bangalore: /\b(bangalore|bengaluru)\b/,
  Pune: /\bpune\b/,
  Mumbai: /\b(mumbai|thane)\b/,
  Hyderabad: /\bhyderabad\b/,
  "Delhi NCR": /\b(delhi|gurgaon|gurugram|noida|ncr)\b/,
  Chennai: /\bchennai\b/,
  Kolkata: /\bkolkata\b/,
  Ahmedabad: /\bahmedabad\b/,
  Jaipur: /\bjaipur\b/,
  Indore: /\bindore\b/,
  Nagpur: /\bnagpur\b/
};

// Words in a typed request that say nothing about its subject.
const FILLER = new Set(
  ("a an and any are also but can do from get find give i in is it just me month months my need new no not of on one ones only or " +
    "paid past days week show some search stipend that the them these those to want with work looking latest recent please " +
    "job jobs intern interns internship internships fresher freshers hiring post posts opening openings role").split(" ")
);

// Hashtags run words together ("#reactdeveloperpune"); these are split back out of the page address.
const GLUED = /(internships?|interns?(?![ae])|developers?|jobs?|hiring|remote|pune|mumbai|bangalore|bengaluru|hyderabad|delhi|noida|chennai|frontend|backend|fullstack|javascript|react|python|java)/g;

// One spelling for text and wanted words. NFKC turns the "bold" Unicode letters of LinkedIn posts into plain ones.
function plain(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\b(front|back|full)[\s_-]*(end|stack)\b/g, "$1$2")
    .replace(/\b(react|node|next|vue)\s*\.?\s*js\b/g, "$1")
    .replace(/\s+/g, " ");
}

const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function mentions(text, word) {
  return new RegExp(`(^|[^a-z0-9+#.])${escape(word)}($|[^a-z0-9+#])`).test(text);
}

// "HTML/CSS" counts when a post says either one.
function has(text, label) {
  const word = plain(label);
  return [word, ...word.split("/")].some((part) => part && mentions(text, part));
}

function slugWords(url) {
  const slug = url.match(/\/posts\/[^/_]*_([^/?]+?)(?:-(?:activity|share|ugcpost)-\d|\/|$)/i)?.[1] || "";
  return slug.replace(/-/g, " ").replace(GLUED, " $1 ");
}

const placesIn = (text) => Object.keys(PLACES).filter((place) => PLACES[place].test(text));

// A typed request replaces the saved place; its latest message that names one wins.
function wantedPlaces(ask, location) {
  if (ask.length) return [...ask].reverse().map((message) => placesIn(plain(message))).find((found) => found.length) || [];
  const saved = plain(location).trim();
  if (!saved) return [];
  const known = placesIn(saved);
  return known.length ? known : [saved];
}

// What a post must be about: the typed subject, else the saved skills and role.
function subjects(skills, role, ask) {
  const typed = ask
    .flatMap((message) => plain(message).match(/[a-z0-9+#./]+/g) || [])
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .filter((word) => word.length > 1 && !FILLER.has(word) && !placesIn(word).length);
  if (typed.length) return [...new Set(typed)];
  const kind = plain(role).replace(/\s*(developer|designer|engineer)$/, "").trim();
  return [...skills, kind, kind === "data analyst" ? "data analytics" : ""].filter(Boolean);
}

function rankPosts(posts, { skills = [], role = "", location = "", ask = [] } = {}) {
  const places = wantedPlaces(ask, location);
  const terms = subjects(skills, role, ask);

  const judged = posts.map((post) => {
    const text = plain(`${post.title} ${post.text || post.snippet} ${slugWords(post.url)}`);
    const named = placesIn(text);
    const fits = places.filter((place) => (PLACES[place] ? PLACES[place].test(text) : mentions(text, place)));
    const about = terms.filter((term) => has(text, term));
    return {
      post,
      about,
      fits,
      // Names another place, and is not open to remote workers either.
      elsewhere: places.length > 0 && !fits.length && named.length > 0 && !named.includes("Remote"),
      junk: SEEKER.test(text) || COURSE.test(text) || (SENIOR.test(text) && !JUNIOR.test(text)),
      score: about.length * 2 + (fits.length ? 3 : 0) + (JUNIOR.test(text) ? 1 : 0) + (HIRING.test(text) ? 1 : 0),
      matchedSkills: skills.filter((skill) => has(text, skill))
    };
  });

  const usable = judged.filter((item) => !item.junk && !item.elsewhere);
  // Off-subject posts go only when enough on-subject ones remain; titles alone can hide a match.
  const onSubject = usable.filter((item) => item.about.length);
  return (onSubject.length >= 3 ? onSubject : usable)
    .sort((a, b) => b.score - a.score || b.post.postedAt.localeCompare(a.post.postedAt))
    .map(({ post: { text, ...post }, matchedSkills, fits }) => ({
      ...post,
      matchedSkills: [...matchedSkills, ...fits.filter((place) => PLACES[place])]
    }));
}

module.exports = { rankPosts };
