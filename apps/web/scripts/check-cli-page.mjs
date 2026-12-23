// The /cli page runs the real CLI, so most of it cannot go stale. This checks the parts we wrote by
// hand (menu, names, colours, package routes) and that the page finds what the generated code does.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compose, LAYER_ORDER } from "@eristack/cli";
import {
  loadCatalog,
  loadStandards,
  loadTemplateLayers,
  readLayerSource,
  templateLayerExists,
} from "@eristack/cli/node";
import { buildApp } from "../src/lib/cli/app.ts";
import { excerptOf, FLOWS, flowsOf } from "../src/lib/cli/flows.ts";
import { LAYER_COLORS } from "../src/lib/cli/layers.ts";
import { COSTING, MENU } from "../src/lib/cli/menu.ts";
import {
  DEFAULT_PICKS,
  MODULES,
  presetPicks,
  PRESETS,
  resolvePicks,
  SIGN_INS,
  toQuery,
} from "../src/lib/cli/picks.ts";
import { PACKAGE_ROUTERS } from "../src/lib/cli/routes.ts";
import { DEMO, demoHash } from "./cli-demo-source.mjs";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(web, "../..");
const problems = new Set();
const read = (file) => fs.readFileSync(path.join(repo, file), "utf8");

const rules = loadStandards();
const ids = LAYER_ORDER.filter((id) => templateLayerExists(id));
const source = {
  catalog: loadCatalog(),
  layers: Object.fromEntries(ids.map((id) => [id, readLayerSource(id)])),
};

// Every offered answer is in the menu.
const inMenu = new Set(MENU.flatMap((group) => [...group.choice, ...group.switches]));
COSTING.forEach((id) => inMenu.add(`costing=${id}`));
// Always on, the off side of a switch, or not a choice on this page.
const elsewhere = /^(archetype|project)=|=(none|rbac|backend-first|documents|google)$/;
const { questions, followUps } = rules.decisions;
for (const menu of [...questions, ...followUps, ...questions.flatMap((item) => item.followUps ?? [])]) {
  for (const option of menu.options) {
    const id = `${menu.id}=${option.value}`;
    if (option.offered && !inMenu.has(id) && !elsewhere.test(id)) {
      problems.add(`The CLI offers ${id}, but src/lib/cli/menu.ts does not have it`);
    }
  }
}

// Every option and layer has a name in both languages.
for (const locale of ["en", "id"]) {
  const { cli } = JSON.parse(fs.readFileSync(path.join(web, `messages/${locale}/cli.json`), "utf8"));
  for (const option of inMenu) {
    const [question, value] = option.split("=");
    const text = cli.options[question]?.[value];
    if (!(typeof text === "string" ? text : text?.label && text?.hint)) {
      problems.add(`messages/${locale}/cli.json has no text for ${option}`);
    }
  }
  for (const id of ids) {
    if (!cli.layers[id]) problems.add(`messages/${locale}/cli.json has no name for layer ${id}`);
  }
  const { cliPicture } = JSON.parse(fs.readFileSync(path.join(web, `messages/${locale}/cli-picture.json`), "utf8"));
  for (const flow of FLOWS) {
    const texts = cliPicture.flows[flow.id] ?? {};
    for (const id of ["title", ...flow.steps.map((step) => step.id)]) {
      if (!texts[id]) problems.add(`messages/${locale}/cli-picture.json has no text for ${flow.id}.${id}`);
    }
    for (const { at } of flow.steps) {
      if (!cliPicture.nodes[at]) problems.add(`messages/${locale}/cli-picture.json has no text for the part ${at}`);
    }
  }
}
for (const id of ids) if (!LAYER_COLORS[id]) problems.add(`src/lib/cli/layers.ts has no colour for ${id}`);

// The routes we list for package routers are the ones the packages mount.
const decorated = (file, until) => {
  const text = read(file);
  const code = until ? text.slice(0, text.indexOf(until)) : text;
  return [...code.matchAll(/^ {2}@(Get|Post|Patch|Put|Delete)\("([^"]*)"\)/gm)].map(
    ([, method, route]) => `${method.toUpperCase()} /${route}`,
  );
};
const mounted = (file, until) => {
  const text = read(file);
  const code = until ? text.slice(0, text.indexOf(until)) : text;
  return [...code.matchAll(/router\.(get|post|patch|put|delete)\("([^"]*)"/g)].map(
    ([, method, route]) => `${method.toUpperCase()} ${route}`,
  );
};
const jwtAuth = decorated(
  "packages/groups/access/src/jwt-auth/nest/controller.ts",
  "export class JwtAuthIssueController",
);
const packageRoutes = {
  DocNumberModule: decorated("packages/groups/business/src/doc-number/nest/controller.ts"),
  HealthController: decorated("packages/groups/runtime/src/health/nest/index.ts"),
  JwtAuthModule: jwtAuth,
  createFileManagerRouter: mounted("packages/groups/files/src/file-manager/express/index.ts"),
  createJwtAuthRouter: jwtAuth,
  createOAuthConsumerRouter: mounted("packages/groups/access/src/oauth/express/index.ts", 'router.post("/token"'),
};
for (const [name, router] of Object.entries(PACKAGE_ROUTERS)) {
  const ours = router.routes.map(([method, route]) => `${method} ${route}`).sort().join(", ");
  const theirs = [...(packageRoutes[name] ?? [])].sort().join(", ");
  if (ours !== theirs) problems.add(`Routes of ${name} in src/lib/cli/routes.ts: ${ours}\n  the package has: ${theirs}`);
}

// Routes anyone may call. A new one has to be added here on purpose.
const OPEN_ROUTES = [
  /^GET \/(health|ready|health\/live|health\/ready)$/,
  /^POST \/auth\/(register|login|refresh|logout)$/,
  /^POST \/auth\/magic-link(\/redeem)?$/,
  /^GET \/auth\/magic-link\/capture$/, // For tests. Answers 404 unless MAGIC_LINK_CAPTURE=1.
  /^(GET|POST) \/oauth\/:provider\/(login|callback)$/,
  /^(GET|PUT) \/files\/blob$/, // The in-memory storage that stands in until you add S3.
];
const SAFE = new Set(["sign-in", "api-key", "operator", "signature"]);

/** Every accepted mix of the single choices, bare and with everything switched on. */
function* spread() {
  const pick = (key, values) => (list) => list.flatMap((item) => values.map((value) => ({ ...item, [key]: value })));
  const lists = [
    pick("http", ["express", "nest"]),
    pick("orm", ["drizzle", "prisma"]),
    pick("sibling", ["none", "other"]),
    pick("tenancy", ["single", "schema-per-tenant"]),
    pick("gateway", ["none", "vercel"]),
    pick("frontend", ["react", "api-only"]),
    pick("buildOrder", ["backend-first", "backseat-first"]),
    pick("modules", [[], [...MODULES]]),
    pick("signIn", [[], [...SIGN_INS]]),
  ].reduce((list, step) => step(list), [DEFAULT_PICKS]);
  for (const item of lists) {
    const full = item.signIn.length > 0;
    yield {
      ...item,
      authorization: full ? "rbac-abac" : "rbac",
      deploy: full || item.gateway === "vercel" ? "vercel" : "node",
      qa: full && item.frontend === "react" ? "playwright" : "none",
    };
  }
}

const examples = JSON.parse(fs.readFileSync(path.join(web, "src/generated/cli-examples.json"), "utf8"));

let apps = 0;
for (const picks of [...Object.keys(PRESETS).map((id) => presetPicks(id)), ...spread()]) {
  const resolved = resolvePicks(rules, picks);
  if (!resolved.ok) continue;
  apps += 1;
  const app = buildApp(rules, source, picks);
  const name = toQuery(picks) || "default";

  if (apps <= 12) {
    const layers = loadTemplateLayers(resolved.result.layers, resolved.answers);
    const real = compose({ blueprint: resolved.result.blueprint, layers });
    if (JSON.stringify(real) !== JSON.stringify(app.files)) problems.add(`${name}: the page and the CLI write different files`);
  }

  if (app.tables.length < 15 || app.tables.some((table) => table.columns.length === 0)) {
    problems.add(`${name}: some tables were not read from the SQL`);
  }
  const seen = new Set();
  for (const route of app.routes) {
    if (seen.has(route.id)) problems.add(`${name}: ${route.id} is listed twice`);
    seen.add(route.id);
    if (!examples[route.id] && !route.id.startsWith("POST /admin/") && !route.id.endsWith(" /ready")) {
      problems.add(`${route.id} has no recorded answer. Run \`node scripts/record-cli-examples.mjs\``);
    }
    if (route.guards.some((guard) => SAFE.has(guard.kind))) continue;
    if (!OPEN_ROUTES.some((pattern) => pattern.test(route.id))) {
      problems.add(`${route.id} (${route.file}) has no sign-in check`);
    }
  }
  for (const flow of flowsOf(picks)) {
    if (flow.route && !seen.has(flow.route)) problems.add(`${name}: the request "${flow.id}" uses ${flow.route}, which is not there`);
    for (const step of flow.steps) {
      if (step.at === "client" && picks.frontend !== "react") continue;
      if (!excerptOf(app, step)) problems.add(`${name}: no code found for step ${flow.id}.${step.id}`);
    }
  }
  const declared = Object.entries(app.files)
    .filter(([file]) => /^apps\/api\/src\/.*(?<!\.test)\.ts$/.test(file))
    .flatMap(([, text]) => [
      ...[...text.matchAll(/\b(?:app|expressApp)\.(?:get|post|put|patch|delete)\(\s*"/g)],
      ...[...text.matchAll(/^ {2}@(?:Get|Post|Put|Patch|Delete)\(/gm)],
    ]).length;
  const found = app.routes.filter((route) => !route.router).length;
  if (declared !== found) problems.add(`${name}: the code declares ${declared} routes, the page found ${found}`);
}

// The demo on the Screens tab is what the CLI writes today.
const demo = buildApp(rules, source, { ...DEFAULT_PICKS, ...DEMO });
const built = JSON.parse(fs.readFileSync(path.join(web, "public/cli-demo/source.json"), "utf8"));
if (built.hash !== demoHash(demo.files)) {
  problems.add("The web templates changed. Run `node scripts/build-cli-demo.mjs` in apps/web and commit public/cli-demo");
}

if (problems.size > 0) {
  console.error([...problems].map((problem) => `✗ ${problem}`).join("\n"));
  process.exit(1);
}
console.log(`cli page: OK (${apps} apps)`);
