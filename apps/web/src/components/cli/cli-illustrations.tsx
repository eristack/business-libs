import type { ReactNode } from "react";

type SceneProps = {
  title: string;
  children: ReactNode;
};

function Scene({ title, children }: SceneProps) {
  return (
    <svg
      viewBox="0 0 240 140"
      role="img"
      aria-label={title}
      className="h-auto w-full text-foreground"
    >
      <rect
        x="0.5"
        y="0.5"
        width="239"
        height="139"
        rx="12"
        fill="var(--surface)"
        stroke="var(--border)"
      />
      {children}
    </svg>
  );
}

function Box({
  x,
  y,
  w,
  h,
  fill = "var(--surface-raised)",
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
}) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx="6"
      fill={fill}
      stroke="var(--border)"
    />
  );
}

function Label({
  x,
  y,
  children,
  muted = false,
}: {
  x: number;
  y: number;
  children: string;
  muted?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={muted ? "var(--muted)" : "var(--foreground)"}
      fontSize="9"
      fontFamily="ui-sans-serif, system-ui, sans-serif"
    >
      {children}
    </text>
  );
}

function AccentBar({ x, y, w }: { x: number; y: number; w: number }) {
  return <rect x={x} y={y} width={w} height="4" rx="2" fill="var(--brand-primary-action)" />;
}

const ILLUSTRATIONS: Record<string, (title: string) => ReactNode> = {
  "archetype:document-erp": (title) => (
    <Scene title={title}>
      <Box x={16} y={18} w={96} h={104} />
      <AccentBar x={28} y={30} w={48} />
      <Label x={28} y={52}>INV-1042</Label>
      <Label x={28} y={68} muted>line · qty · price</Label>
      <Label x={28} y={84} muted>line · qty · price</Label>
      <Box x={128} y={28} w={96} h={36} />
      <Label x={140} y={50}>orders</Label>
      <Box x={128} y={76} w={96} h={36} />
      <Label x={140} y={98}>invoices</Label>
    </Scene>
  ),
  "archetype:inventory-accounting": (title) => (
    <Scene title={title}>
      <Box x={16} y={22} w={64} h={96} />
      <Label x={26} y={48}>stock</Label>
      <Box x={88} y={22} w={64} h={96} />
      <Label x={100} y={48}>ledger</Label>
      <Box x={160} y={22} w={64} h={96} />
      <Label x={172} y={48}>docs</Label>
    </Scene>
  ),
  "archetype:service-job": (title) => (
    <Scene title={title}>
      <Box x={20} y={24} w={200} h={28} />
      <Label x={32} y={42}>JOB-018 · open</Label>
      <Box x={20} y={62} w={200} h={54} />
      <Label x={32} y={84}>labour · parts · travel</Label>
      <Label x={32} y={102} muted>same document-lines spine</Label>
    </Scene>
  ),
  "archetype:custom": (title) => (
    <Scene title={title}>
      <Box x={18} y={22} w={60} h={44} />
      <Label x={30} y={48}>mod A</Label>
      <Box x={90} y={22} w={60} h={44} />
      <Label x={102} y={48}>mod B</Label>
      <Box x={162} y={22} w={60} h={44} />
      <Label x={174} y={48}>mod C</Label>
      <Box x={18} y={78} w={204} h={40} />
      <Label x={32} y={102}>pick modules yourself</Label>
    </Scene>
  ),
  "http:express": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={204} h={84} />
      <AccentBar x={32} y={44} w={56} />
      <Label x={32} y={68}>apps/api · Express</Label>
      <Label x={32} y={88} muted>create*Router adapters</Label>
    </Scene>
  ),
  "http:nest": (title) => (
    <Scene title={title}>
      <Box x={18} y={22} w={204} h={28} />
      <Label x={32} y={40}>AppModule</Label>
      <Box x={18} y={58} w={96} h={58} />
      <Label x={30} y={90}>AuthModule</Label>
      <Box x={126} y={58} w={96} h={58} />
      <Label x={138} y={90}>DocsModule</Label>
    </Scene>
  ),
  "orm:drizzle": (title) => (
    <Scene title={title}>
      <Box x={18} y={24} w={92} h={92} />
      <Label x={30} y={52}>schema.ts</Label>
      <Label x={30} y={70} muted>openDrizzle</Label>
      <Box x={130} y={24} w={92} h={92} />
      <Label x={142} y={52}>pgsql</Label>
      <Label x={142} y={70} muted>sqlite tests</Label>
    </Scene>
  ),
  "orm:prisma": (title) => (
    <Scene title={title}>
      <Box x={18} y={24} w={204} h={40} />
      <Label x={32} y={48}>schema.prisma</Label>
      <Box x={18} y={76} w={204} h={40} />
      <Label x={32} y={100}>openPrisma · fragments</Label>
    </Scene>
  ),
  "sibling:none": (title) => (
    <Scene title={title}>
      <Box x={48} y={28} w={144} h={84} />
      <Label x={72} y={68}>one ORM</Label>
      <Label x={72} y={86} muted>owns migrations</Label>
    </Scene>
  ),
  "sibling:other": (title) => (
    <Scene title={title}>
      <Box x={16} y={28} w={96} h={84} />
      <Label x={28} y={64}>primary</Label>
      <Label x={28} y={82} muted>migrates</Label>
      <Box x={128} y={28} w={96} h={84} />
      <Label x={140} y={64}>sibling</Label>
      <Label x={140} y={82} muted>same tables</Label>
    </Scene>
  ),
  "tenancy:single": (title) => (
    <Scene title={title}>
      <Box x={40} y={24} w={160} h={92} />
      <Label x={72} y={64}>one schema</Label>
      <Label x={72} y={82} muted>one database</Label>
    </Scene>
  ),
  "tenancy:schema-per-tenant": (title) => (
    <Scene title={title}>
      <Box x={14} y={22} w={100} h={96} />
      <Label x={26} y={46}>acme.</Label>
      <Box x={26} y={58} w={76} h={44} fill="var(--surface)" />
      <Label x={36} y={84} muted>schema</Label>
      <Box x={126} y={22} w={100} h={96} />
      <Label x={138} y={46}>beta.</Label>
      <Box x={138} y={58} w={76} h={44} fill="var(--surface)" />
      <Label x={148} y={84} muted>schema</Label>
    </Scene>
  ),
  "gateway:none": (title) => (
    <Scene title={title}>
      <Box x={18} y={40} w={80} h={60} />
      <Label x={34} y={74}>browser</Label>
      <Label x={112} y={74}>→</Label>
      <Box x={142} y={40} w={80} h={60} />
      <Label x={158} y={74}>API host</Label>
    </Scene>
  ),
  "gateway:vercel": (title) => (
    <Scene title={title}>
      <Box x={14} y={22} w={212} h={32} />
      <Label x={26} y={42}>{"{tenant}.domain/{app}"}</Label>
      <Box x={14} y={66} w={100} h={52} />
      <Label x={28} y={96}>acme</Label>
      <Box x={126} y={66} w={100} h={52} />
      <Label x={140} y={96}>beta</Label>
    </Scene>
  ),
  "frontend:react": (title) => (
    <Scene title={title}>
      <Box x={14} y={16} w={212} h={22} />
      <Label x={22} y={31}>INV-1  ·  JOB-4  ·  PO-9</Label>
      <Box x={14} y={46} w={212} h={76} />
      <AccentBar x={26} y={60} w={40} />
      <Label x={26} y={84}>multitab workspace</Label>
      <Label x={26} y={102} muted>Vite · TanStack · shadcn</Label>
    </Scene>
  ),
  "frontend:api-only": (title) => (
    <Scene title={title}>
      <Box x={40} y={28} w={160} h={84} />
      <Label x={78} y={68}>apps/api</Label>
      <Label x={70} y={86} muted>no apps/web</Label>
    </Scene>
  ),
  "buildOrder:backend-first": (title) => (
    <Scene title={title}>
      <Box x={18} y={36} w={88} h={68} />
      <Label x={32} y={74}>Horizon B</Label>
      <Label x={118} y={74}>→</Label>
      <Box x={142} y={36} w={80} h={68} />
      <Label x={154} y={74}>live API</Label>
    </Scene>
  ),
  "buildOrder:backseat-first": (title) => (
    <Scene title={title}>
      <Box x={14} y={28} w={96} h={84} />
      <Label x={26} y={64}>Horizon A</Label>
      <Label x={26} y={82} muted>Backseat</Label>
      <Label x={118} y={74}>→</Label>
      <Box x={142} y={28} w={84} h={84} />
      <Label x={154} y={74}>Horizon B</Label>
    </Scene>
  ),
  "modules:documents": (title) => (
    <Scene title={title}>
      <Box x={18} y={20} w={204} h={28} />
      <Label x={30} y={38}>header · number · status</Label>
      <Box x={18} y={56} w={204} h={22} />
      <Label x={30} y={71}>QUPS line</Label>
      <Box x={18} y={86} w={204} h={22} />
      <Label x={30} y={101}>QUPS line</Label>
    </Scene>
  ),
  "modules:accounting": (title) => (
    <Scene title={title}>
      <Box x={18} y={24} w={204} h={92} />
      <Label x={32} y={52}>financial ledger</Label>
      <Label x={32} y={72} muted>hash chain · periods</Label>
      <AccentBar x={32} y={88} w={80} />
    </Scene>
  ),
  "modules:inventory": (title) => (
    <Scene title={title}>
      <Box x={18} y={24} w={60} h={92} />
      <Label x={28} y={72}>lot A</Label>
      <Box x={90} y={24} w={60} h={92} />
      <Label x={100} y={72}>lot B</Label>
      <Box x={162} y={24} w={60} h={92} />
      <Label x={172} y={72}>qty</Label>
    </Scene>
  ),
  "qa:none": (title) => (
    <Scene title={title}>
      <Box x={40} y={24} w={160} h={92} />
      <Label x={72} y={70} muted>no browser tests</Label>
    </Scene>
  ),
  "qa:playwright": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={96} h={84} />
      <Label x={32} y={64}>crawl</Label>
      <Label x={32} y={82} muted>login setup</Label>
      <Box x={126} y={28} w={96} h={84} />
      <Label x={140} y={74}>qa.yml CI</Label>
    </Scene>
  ),
  "modules:payments": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={96} h={84} />
      <Label x={36} y={74}>Stripe</Label>
      <Box x={126} y={28} w={96} h={84} />
      <Label x={144} y={74}>Xendit</Label>
    </Scene>
  ),
  "modules:messaging": (title) => (
    <Scene title={title}>
      <Box x={18} y={22} w={204} h={28} />
      <Label x={32} y={40}>email</Label>
      <Box x={18} y={56} w={204} h={28} />
      <Label x={32} y={74}>SMS</Label>
      <Box x={18} y={90} w={204} h={28} />
      <Label x={32} y={108}>WhatsApp</Label>
    </Scene>
  ),
  "modules:files": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={64} h={84} />
      <Label x={32} y={74}>PDF</Label>
      <Box x={88} y={28} w={64} h={84} />
      <Label x={98} y={74}>CSV</Label>
      <Box x={158} y={28} w={64} h={84} />
      <Label x={168} y={74}>S3</Label>
    </Scene>
  ),
  "signIn:oauth-client": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={204} h={36} />
      <Label x={32} y={50}>Continue with Google</Label>
      <Box x={18} y={76} w={204} h={36} />
      <Label x={32} y={98} muted>PKCE · jwt-auth session</Label>
    </Scene>
  ),
  "signIn:oauth-provider": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={204} h={84} />
      <Label x={32} y={64}>partner apps</Label>
      <Label x={32} y={84} muted>authorization server</Label>
    </Scene>
  ),
  "signIn:magic-link": (title) => (
    <Scene title={title}>
      <Box x={28} y={28} w={184} h={84} />
      <Label x={48} y={64}>inbox · redeem link</Label>
      <Label x={48} y={84} muted>issues jwt-auth session</Label>
    </Scene>
  ),
  "signIn:api-keys": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={204} h={84} />
      <Label x={32} y={60}>prefix_secret</Label>
      <Label x={32} y={82} muted>partner /partner routes</Label>
    </Scene>
  ),
  "oauthProviders:google": (title) => (
    <Scene title={title}>
      <Box x={48} y={32} w={144} h={76} />
      <Label x={88} y={74}>Google</Label>
    </Scene>
  ),
  "oauthProviders:microsoft": (title) => (
    <Scene title={title}>
      <Box x={48} y={32} w={144} h={76} />
      <Label x={80} y={74}>Microsoft</Label>
    </Scene>
  ),
  "oauthProviders:github": (title) => (
    <Scene title={title}>
      <Box x={48} y={32} w={144} h={76} />
      <Label x={90} y={74}>GitHub</Label>
    </Scene>
  ),
  "oauthProviders:apple": (title) => (
    <Scene title={title}>
      <Box x={48} y={32} w={144} h={76} />
      <Label x={96} y={74}>Apple</Label>
    </Scene>
  ),
  "oauthProviders:okta": (title) => (
    <Scene title={title}>
      <Box x={48} y={32} w={144} h={76} />
      <Label x={96} y={74}>Okta</Label>
    </Scene>
  ),
  "authorization:rbac": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={96} h={84} />
      <Label x={40} y={74}>roles</Label>
      <Box x={126} y={28} w={96} h={84} />
      <Label x={140} y={74}>permissions</Label>
    </Scene>
  ),
  "authorization:rbac-abac": (title) => (
    <Scene title={title}>
      <Box x={18} y={22} w={204} h={40} />
      <Label x={32} y={46}>RBAC roles</Label>
      <Box x={18} y={74} w={204} h={44} />
      <Label x={32} y={100}>ABAC attributes</Label>
    </Scene>
  ),
  "deploy:vercel": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={204} h={84} />
      <Label x={32} y={64}>Vercel + Postgres</Label>
      <Label x={32} y={84} muted>vercel.json · maxDuration</Label>
    </Scene>
  ),
  "deploy:node": (title) => (
    <Scene title={title}>
      <Box x={18} y={28} w={204} h={84} />
      <Label x={32} y={64}>Node host</Label>
      <Label x={32} y={84} muted>long-running process</Label>
    </Scene>
  ),
  "project:prompt": (title) => (
    <Scene title={title}>
      <Box x={18} y={22} w={204} h={28} />
      <Label x={32} y={40}>name · scope</Label>
      <Box x={18} y={56} w={204} h={28} />
      <Label x={32} y={74}>locales en + id</Label>
      <Box x={18} y={90} w={204} h={28} />
      <Label x={32} y={108}>git · install</Label>
    </Scene>
  ),
  "costing:fifo": (title) => (
    <Scene title={title}>
      <Box x={18} y={40} w={48} h={60} />
      <Label x={30} y={74}>1</Label>
      <Box x={74} y={40} w={48} h={60} />
      <Label x={86} y={74}>2</Label>
      <Box x={130} y={40} w={48} h={60} />
      <Label x={142} y={74}>3</Label>
      <Label x={186} y={74}>FIFO</Label>
    </Scene>
  ),
  "costing:lifo": (title) => (
    <Scene title={title}>
      <Box x={18} y={40} w={48} h={60} />
      <Label x={30} y={74}>3</Label>
      <Box x={74} y={40} w={48} h={60} />
      <Label x={86} y={74}>2</Label>
      <Box x={130} y={40} w={48} h={60} />
      <Label x={142} y={74}>1</Label>
      <Label x={186} y={74}>LIFO</Label>
    </Scene>
  ),
  "costing:fefo": (title) => (
    <Scene title={title}>
      <Box x={28} y={28} w={184} h={84} />
      <Label x={48} y={64}>earliest expiry first</Label>
      <Label x={48} y={84} muted>FEFO</Label>
    </Scene>
  ),
  "costing:hifo": (title) => (
    <Scene title={title}>
      <Box x={28} y={28} w={184} h={84} />
      <Label x={48} y={64}>highest cost first</Label>
      <Label x={48} y={84} muted>HIFO</Label>
    </Scene>
  ),
  "costing:lofo": (title) => (
    <Scene title={title}>
      <Box x={28} y={28} w={184} h={84} />
      <Label x={48} y={64}>lowest cost first</Label>
      <Label x={48} y={84} muted>LOFO</Label>
    </Scene>
  ),
  "costing:movingAverage": (title) => (
    <Scene title={title}>
      <Box x={28} y={28} w={184} h={84} />
      <Label x={48} y={64}>moving average</Label>
      <Label x={48} y={84} muted>qty-weighted cost</Label>
    </Scene>
  ),
  "costing:weightedAverage": (title) => (
    <Scene title={title}>
      <Box x={28} y={28} w={184} h={84} />
      <Label x={48} y={64}>weighted average</Label>
      <Label x={48} y={84} muted>period blend</Label>
    </Scene>
  ),
  "costing:standardCost": (title) => (
    <Scene title={title}>
      <Box x={28} y={28} w={184} h={84} />
      <Label x={48} y={64}>standard unit cost</Label>
      <Label x={48} y={84} muted>variance on layers</Label>
    </Scene>
  ),
};

export function CliIllustration({
  illustrationId,
  title,
}: {
  illustrationId: string;
  title: string;
}) {
  const render = ILLUSTRATIONS[illustrationId];
  if (!render) {
    return (
      <Scene title={title}>
        <Label x={24} y={74}>{title}</Label>
      </Scene>
    );
  }
  return render(title);
}

export function cliIllustrationIds(): string[] {
  return Object.keys(ILLUSTRATIONS);
}
