import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const capability = JSON.parse(readFileSync(resolve(process.cwd(), "src-tauri/capabilities/default.json"), "utf8"));
const tauriConfig = JSON.parse(readFileSync(resolve(process.cwd(), "src-tauri/tauri.conf.json"), "utf8"));
const viteConfig = readFileSync(resolve(process.cwd(), "vite.config.ts"), "utf8");
const attachmentActions = readFileSync(resolve(process.cwd(), "src/attachmentActions.ts"), "utf8");

type Permission = string | { identifier: string; allow?: Array<{ path?: string; url?: string }> };

const permissions: Permission[] = capability.permissions;

function scopeOf(identifier: string): string[] {
  const permission = permissions.find(
    (entry): entry is { identifier: string; allow?: Array<{ path?: string }> } =>
      typeof entry !== "string" && entry.identifier === identifier,
  );
  return (permission?.allow ?? []).flatMap((scope) => (scope.path ? [scope.path] : []));
}

/** Pastas pessoais que o app pode abrir/gravar (as mesmas desde a 0.9.3). */
const PERSONAL_FOLDERS = ["$DOCUMENT/**", "$DOWNLOAD/**", "$DESKTOP/**", "$PICTURE/**"];

describe("configuração de segurança", () => {
  it("mantém o servidor Vite restrito ao loopback", () => {
    expect(viteConfig).toMatch(/host:\s*["']127\.0\.0\.1["']/);
    expect(viteConfig).not.toMatch(/host:\s*["']0\.0\.0\.0["']/);
    expect(viteConfig).not.toMatch(/allowedHosts:\s*true/);
  });

  it("não concede permissões recursivas de filesystem ou abertura global", () => {
    expect(permissions).not.toContain("opener:default");
    expect(permissions).not.toContain("fs:default");
    expect(permissions).not.toContain("fs:allow-applocaldata-read-recursive");
    expect(permissions).not.toContain("fs:allow-applocaldata-write-recursive");

    const pathScopes = permissions.flatMap((permission) =>
      typeof permission === "string"
        ? []
        : (permission.allow ?? []).flatMap((scope) => (scope.path ? [scope.path] : [])),
    );
    expect(pathScopes).not.toContain("**");
    expect(
      pathScopes
        .filter((path) => path.startsWith("$APPLOCALDATA/"))
        .every((path) => path === "$APPLOCALDATA/workspace.json" || path === "$APPLOCALDATA/workspace.json.tmp-*"),
    ).toBe(true);

    const urlPermission = permissions.find(
      (permission) => typeof permission !== "string" && permission.identifier === "opener:allow-open-url",
    );
    expect(urlPermission).toMatchObject({ allow: [{ url: "http://*" }, { url: "https://*" }] });
    expect(attachmentActions).toContain("tauri.opener?.openUrl");
    expect(attachmentActions).toContain('"plugin:opener|open_url"');
    expect(attachmentActions).not.toMatch(/child_process|Command\.new|shell:allow-open/);
  });

  it("limita o diálogo do sistema a abrir e salvar arquivos", () => {
    expect(permissions).toContain("dialog:allow-open");
    expect(permissions).toContain("dialog:allow-save");
    // `dialog:default` traria mensagens e confirmações nativas, que o app não usa.
    expect(permissions).not.toContain("dialog:default");
    expect(permissions).not.toContain("dialog:allow-ask");
    expect(permissions).not.toContain("dialog:allow-confirm");
    expect(permissions).not.toContain("dialog:allow-message");
    // Nenhum acesso a executáveis ou shell.
    expect(permissions).not.toContain("shell:allow-open");
    expect(permissions.some((entry) => String(entry).includes("process:allow"))).toBe(false);
  });

  it("só grava exportações nas pastas pessoais do usuário", () => {
    expect(scopeOf("fs:allow-write-file")).toEqual(PERSONAL_FOLDERS);
  });

  it("serve imagens locais apenas no escopo das pastas pessoais", () => {
    const security = tauriConfig.app.security;
    expect(security.assetProtocol).toMatchObject({ enable: true });
    expect(security.assetProtocol.scope).toEqual(PERSONAL_FOLDERS);
    // O resto da política segue fechado: sem eval, sem objetos, sem frames.
    expect(security.csp).toContain("object-src 'none'");
    expect(security.csp).toContain("base-uri 'none'");
    expect(security.csp).toContain("script-src 'self'");
    expect(security.csp).toContain("img-src 'self' data: blob: https: asset: http://asset.localhost");
    expect(security.csp).not.toContain("unsafe-eval");
    expect(security.csp).not.toContain("frame-src");
  });
});
