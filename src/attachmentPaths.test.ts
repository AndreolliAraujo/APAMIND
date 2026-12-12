import { describe, expect, it } from "vitest";
import { baseName, droppedFilePath, extensionOf, inferAttachType } from "./attachmentPaths";

describe("attachmentPaths", () => {
  it("extrai a extensão ignorando consulta, maiúsculas e pontos finais", () => {
    expect(extensionOf("C:\\fotos\\Praia.JPG")).toBe("jpg");
    expect(extensionOf("C:\\a\\doc.PDF")).toBe("pdf");
    expect(extensionOf("https://exemplo.com/imagem.png?raw=1")).toBe("png");
    expect(extensionOf("sem-extensao")).toBe("");
    expect(extensionOf("C:\\pasta.com\\arquivo")).toBe("");
  });

  it("usa o último segmento do caminho como nome, sem decodificar duas vezes", () => {
    expect(baseName("C:\\Users\\Ana\\Pictures\\praia.jpg")).toBe("praia.jpg");
    expect(baseName("/home/ana/notas.md")).toBe("notas.md");
    expect(baseName("https://exemplo.com/pasta/arquivo%20final.pdf?x=1")).toBe("arquivo final.pdf");
    // Sem nome no último segmento, devolve o próprio caminho (nunca vazio).
    expect(baseName("C:\\")).toBe("C:\\");
  });

  it("deduz o tipo do anexo pela extensão", () => {
    expect(inferAttachType("C:\\fotos\\praia.png")).toBe("image");
    expect(inferAttachType("C:\\docs\\contrato.PDF")).toBe("pdf");
    expect(inferAttachType("C:\\docs\\planilha.xlsx")).toBe("xls");
    expect(inferAttachType("C:\\docs\\notas.md")).toBe("doc");
    expect(inferAttachType("C:\\videos\\demo.mp4")).toBe("video");
    expect(inferAttachType("C:\\a\\musica.flac")).toBe("audio");
    expect(inferAttachType("C:\\a\\arquivo.xyz")).toBeNull();
    expect(inferAttachType("https://exemplo.com")).toBeNull();
  });

  it("só devolve caminho quando o File traz um (desktop)", () => {
    const withPath = { name: "a.png", path: "C:\\a\\a.png" } as unknown as File;
    const withoutPath = { name: "a.png" } as unknown as File;
    expect(droppedFilePath(withPath)).toBe("C:\\a\\a.png");
    expect(droppedFilePath(withoutPath)).toBeNull();
  });
});
