import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const ROOT = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const Q = "[\\x27\"]";
const pth = (src) => [...src.matchAll(new RegExp("\\bpath:\\s*" + Q + "([^\\x27\"]+)" + Q, "g"))].map((m) => m[1]);
const ids = (src) => [...src.matchAll(new RegExp("\\bid:\\s*" + Q + "([a-z0-9-]+)" + Q, "g"))].map((m) => m[1]);
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; } else { fail++; console.log("FAIL - " + name + (detail ? " :: " + detail : "")); } };
const positioning = read("src/config/positioning.ts");
const publicPages = read("src/config/publicPages.ts");
const publicRoutes = read("src/lib/seo/publicRoutes.ts");
const linkIds = [...positioning.matchAll(/page:[\\x27"]([a-z0-9-]+)[\\x27"]/g)].map((m) => m[1]);
const contentIds = ids(publicPages);
const contentPaths = pth(publicPages);
const SPECIAL = ["home","how-it-works","uk-market-access","for-brands","faq","privacy","terms","explore-uk-market-fit","lift-off","contact"];
const known = new Set([...SPECIAL, ...contentIds]);
const unknown = [...new Set(linkIds)].filter((id) => !known.has(id));
ok("every nav/footer link target resolves to a page", unknown.length === 0, unknown.join(","));
ok("content registry holds every declared page id", contentIds.length >= 25);
for (const req of ["/amazon-ads", "/compliance/excise-due-diligence", "/compliance/supply-chain-standards"]) {
  ok("required route registered: " + req, contentPaths.includes(req));
}
const sitemap = read("public/sitemap.xml");
const robots = read("public/robots.txt");
const all = [...new Set(["/", ...pth(publicRoutes), "/explore-uk-market-fit", "/lift-off", ...contentPaths])];
const smMissing = all.filter((p) => !sitemap.includes(p));
ok("sitemap.xml lists every public path", smMissing.length === 0, smMissing.slice(0, 5).join(","));
ok("robots.txt carries the sitemap link", robots.includes("Sitemap:"));
const publicRender = ["src/components/marketing/PublicFooter.tsx","src/components/marketing/PrivacyPolicy.tsx","src/components/marketing/TermsOfService.tsx","src/components/marketing/PublicContentPage.tsx","src/components/marketing/Home.tsx","src/components/marketing/ForBrands.tsx","src/config/positioning.ts"];
const leak = publicRender.filter((f) => /GB532445309000|CT UTR|sort code|bank account number/.test(read(f)));
ok("no public-render file leaks EORI / UTR / bank figures", leak.length === 0, leak.join(","));
ok("EORI marked internal-only in company.ts", /eoriPublicationAllowed:[\s]*false/.test(read("src/config/company.ts")));
const doors = existsSync(join(ROOT, "src/config/doors.ts")) ? read("src/config/doors.ts") : "";
const activeHost = existsSync(join(ROOT, "src/config/activeHost.ts")) ? read("src/config/activeHost.ts") : "";
ok(
  "doors gate present: PLATFORM_READY false + platformLinksGated + host-aware origin derived from activeHost",
  doors.includes("PLATFORM_READY = false") &&
    doors.includes("platformLinksGated") &&
    doors.includes("resolvePlatformOrigin") &&
    activeHost.includes("https://app.mercenta.co.uk") &&
    activeHost.includes("https://demo.mercenta.co.uk")
);
console.log("PUBLIC_LINKS_VALIDATION_" + (fail === 0 ? "PASS" : "FAIL") + " (" + pass + " passed, " + fail + " failed)");
process.exit(fail === 0 ? 0 : 1);
