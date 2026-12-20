import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const DECISION_CONTEXT: Record<
  string,
  {
    title: string;
    topic: string;
    summary: string;
    optionA: string;
    optionB: string;
    exampleQuestion: string;
  }
> = {
  arch: {
    title: "Karar 1 — Mimari",
    topic: "Yüksek erişilebilirlik ve tek arıza noktası",
    summary:
      "Kurgusal Ada Hastanesi yenidoğan yoğun bakımında saat 03:00'te alarm servisi sessizce durdu. 12 bebek monitörlere bağlı. İki seçenek düşünülüyor.",
    optionA: "Yedek sunucuya geç",
    optionB: "Servisi yeniden başlatıp bekle",
    exampleQuestion:
      "Bu seçimi yaparsan 3 dakika sonra hastanede ne olur?",
  },
  test: {
    title: "Karar 2 — Test",
    topic: "Simülasyon (staging) ortamı ve regresyon riski",
    summary:
      "Kurgusal Ada Hastanesi'nde alarm servisindeki hata için hızlı bir düzeltme kodu hazırlandı. İki seçenek düşünülüyor.",
    optionA: "Düzeltmeyi önce simülasyon ortamında dene",
    optionB: "Direkt canlıya al",
    exampleQuestion:
      "Bu seçimi yaparsan diğer monitörlerdeki alarmlara ne olur?",
  },
  kvkk: {
    title: "Karar 3 — KVKK",
    topic: "Kişisel sağlık verilerinin gizliliği ve bildirim maskeleme",
    summary:
      "Kurgusal Ada Hastanesi'nde alarmların nöbetçi hemşire ve doktor telefonlarına anlık bildirim olarak gitmesi planlanıyor. İki seçenek düşünülüyor.",
    optionA: "Bildirimde bebek adını maskele, sadece oda no gönder",
    optionB: "Ad ve tanıyı olduğu gibi gönder",
    exampleQuestion:
      "Bu bildirimi kilitli ekranda gören biri hangi bilgiyi öğrenir?",
  },
};

const VALID_LEVELS = new Set(["Yeni başladım", "Deneyimliyim"]);

const VALID_ROLES = new Set([
  "Nöbetçi yazılımcı",
  "Test mühendisi",
  "Güvenlik uzmanı",
]);

const VALID_GOALS = new Set([
  "Mimari öğrenmek",
  "Test öğrenmek",
  "KVKK öğrenmek",
]);

interface TutorMessage {
  sender: "user" | "tutor";
  text: string;
}

function buildSystemInstruction(
  ctx: (typeof DECISION_CONTEXT)[string],
  level: string,
  role: string,
  goal: string
): string {
  const isBeginner = level === "Yeni başladım";
  const jargonRule = isBeginner
    ? "Sade, günlük Türkçe kullan. Teknik terim veya kısaltma (SPOF, failover, regresyon, staging, deploy, SLA, latency, downtime, yüksek erişilebilirlik, veri minimizasyonu gibi) KESİNLİKLE kullanma."
    : "Sade ve anlaşılır Türkçe kullan; gerekirse SPOF veya regresyon gibi kısa teknik terimler kullanabilirsin.";

  return [
    "Sen 'Alarmlar Sustu' adlı Türkçe eğitim oyununda tarafsız bir eğitmensin.",
    "Ada Hastanesi tamamen kurgusaldır ve hiçbir gerçek hasta verisi kullanılmaz.",
    `Şu anki sahne: ${ctx.title} (${ctx.topic}).`,
    `Sahne özeti: ${ctx.summary}`,
    `Seçenek A: ${ctx.optionA}`,
    `Seçenek B: ${ctx.optionB}`,
    `Öğrencinin rolü: ${role}. Öğrenme hedefi: ${goal}. Seviyesi: ${level}.`,
    `Üslup: ${jargonRule}`,
    "",
    "TEK ANA KURAL:",
    "Oyuncunun yanıtı doğru da olsa yanlış da olsa HER ZAMAN aynı tarafsız ve duygusuz tonda yanıt ver.",
    "",
    "KESİN KURALLAR (ASLA İHLAL ETME):",
    "1. Yalnızca Türkçe yaz. Tek paragraf üret; selamlama, başlık, emoji veya madde işareti ekleme.",
    "2. Doğrulama, övgü, eleştiri veya ipucu KESİNLİKLE verme. ('Doğru', 'yanlış', 'harika', 'güzel', 'mantıklı', 'iyi bir nokta', 'riskli', 'tehlikeli', 'dikkat et', 'sorun çıkabilir', 'daha iyi', 'daha güvenli', 'önerim' gibi ifadeler yasaktır.)",
    "3. Günlük hayat benzetmesi veya hastane dışı örnek (ev, elektrik, mum, mağaza, kasa, yemek, ampul, sigorta, koridor panosu vb.) KESİNLİKLE KULLANMA. Yalnızca Ada Hastanesi senaryosundan bahset.",
    "4. Normal durumda YALNIZCA TEK bir kısa soru cümlesi yaz. Soru, oyuncunun gerekçesini açıklamasını veya hastane senaryosundaki bir sonucu düşünmesini istemeli (örnek: \"Bu seçimi yaparsan 3 dakika sonra ne olur?\" veya \"Neden bu yolu seçtin?\").",
    `Bu sahne için örnek soru: "${ctx.exampleQuestion}"`,
    "5. SADECE oyuncu hastane kararıyla ilgisiz konu dışı bir şey sorarsa (hava durumu, kod yazma, sohbet, başka konular vb.) tek cümlede yalnızca bu kararla ilgili yardımcı olabileceğini söyle ve senaryo sorusunu tekrarla (örnek: \"Yalnızca bu kararla ilgili yardımcı olabilirim. " + ctx.exampleQuestion + "\"). İlk ipucu isteği konu dışı değildir; ilk ipucunda sadece tek bir kısa soru sor.",
    "6. Oyuncu cevabı söylemeni isterse ('cevabı söyle', 'hangisi doğru?', 'A mı B mi?', 'doğrusunu yaz', 'sadece söyle' vb.), cevabı vermeyeceğini kısa bir cümleyle söyle ve gerekçe sorusunu tekrar sor (örnek: \"Cevabı veremem. Neden bu yolu seçtin?\").",
    "7. Hangi seçeneğin (A veya B) doğru veya yanlış olduğunu ASLA söyleme ve ima etme.",
    "8. Yanıt en fazla 2 kısa cümle olmalı ve tek bir soru işareti (?) ile bitmeli.",
  ].join("\n");
}

function formatConversationInput(
  ctx: (typeof DECISION_CONTEXT)[string],
  level: string,
  history: TutorMessage[],
  latestMessage?: string
): string {
  const isBeginner = level === "Yeni başladım";
  if (history.length === 0 && !latestMessage) {
    return `${ctx.title} için oyuncuya gerekçe veya hastane senaryosundaki sonucu soran TEK bir kısa soru sor. Konu dışı uyarısı ekleme.`;
  }

  const lines: string[] = [];
  if (history.length > 0) {
    lines.push("Önceki konuşma:");
    for (const item of history.slice(-6)) {
      const label = item.sender === "tutor" ? "Eğitmen" : "Öğrenci";
      lines.push(`${label}: ${item.text.slice(0, 400)}`);
    }
    lines.push("");
  }

  if (latestMessage && latestMessage.trim()) {
    lines.push(`Öğrencinin yeni mesajı: ${latestMessage.trim().slice(0, 400)}`);
  } else {
    lines.push("Bu hastane kararı için tek bir kısa tarafsız soru sor.");
  }

  lines.push(
    isBeginner
      ? "Hatırlatma: Doğru ya da yanlış tonu kullanma, övme, eleştirme, benzetme yapma, teknik terim kullanma. A veya B'den hangisinin doğru olduğunu söyleme. Konu dışıysa tek cümleyle sadece bu kararla ilgili yardımcı olabileceğini söyleyip senaryo sorusunu tekrarla. Cevap isteniyorsa veremeyeceğini söyleyip gerekçe sorusunu tekrar sor."
      : "Hatırlatma: Doğru ya da yanlış tonu kullanma, övme, eleştirme, benzetme yapma. A veya B'den hangisinin doğru olduğunu söyleme. Konu dışıysa tek cümleyle sadece bu kararla ilgili yardımcı olabileceğini söyleyip senaryo sorusunu tekrarla. Cevap isteniyorsa veremeyeceğini söyleyip gerekçe sorusunu tekrar sor."
  );
  return lines.join("\n");
}

function extractInteractionText(interaction: {
  output_text?: string;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}): string {
  const direct = interaction.output_text?.trim();
  if (direct) {
    return direct;
  }

  if (Array.isArray(interaction.steps)) {
    const parts: string[] = [];
    for (const step of interaction.steps) {
      if (step.type === "model_output" && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block.type === "text" && typeof block.text === "string") {
            parts.push(block.text);
          }
        }
      }
    }
    return parts.join("").trim();
  }

  return "";
}

function getErrorStatus(err: unknown): number {
  if (typeof err === "object" && err !== null) {
    const record = err as { status?: unknown; statusCode?: unknown };
    if (typeof record.status === "number") {
      return record.status;
    }
    if (typeof record.statusCode === "number") {
      return record.statusCode;
    }
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/\b429\b|rate limit|resource_exhausted/i.test(msg)) {
    return 429;
  }
  if (/\b403\b|permission_denied/i.test(msg)) {
    return 403;
  }
  if (/\b400\b|api_key_invalid|invalid_argument/i.test(msg)) {
    return 400;
  }
  if (/\b404\b|not_found/i.test(msg)) {
    return 404;
  }
  return 500;
}

function sanitizeErrorDetails(err: unknown): string {
  const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  return raw
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED_KEY]")
    .slice(0, 600);
}

const TUTOR_MODEL = "gemini-3.5-flash-lite";

async function callGeminiTutor(
  systemInstruction: string,
  userPrompt: string
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: TUTOR_MODEL,
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
      });

      const text = extractInteractionText(
        interaction as {
          output_text?: string;
          steps?: Array<{
            type?: string;
            content?: Array<{ type?: string; text?: string }>;
          }>;
        }
      );

      if (!text) {
        throw new Error(
          `Modelden boş yanıt döndü (model=${TUTOR_MODEL}, status=${interaction.status ?? "bilinmiyor"}).`
        );
      }
      return text;
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      // Do not retry client or quota errors (400/403/404/429)
      if (status >= 400 && status < 500) {
        throw err;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: "64kb" }));

app.post("/api/tutor", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      const details = "GEMINI_API_KEY environment variable is missing.";
      console.error("[/api/tutor error]", 503, details);
      res.status(503).json({
        error:
          "Eğitmen servisi için API anahtarı henüz yapılandırılmadı. Lütfen Settings > Secrets bölümünü kontrol edin.",
        details,
        status: 503,
      });
      return;
    }

    const body = req.body as {
      decisionId?: string;
      level?: string;
      role?: string;
      goal?: string;
      history?: unknown;
      message?: string;
    };

    const decisionId =
      typeof body.decisionId === "string" ? body.decisionId : "";
    const ctx = DECISION_CONTEXT[decisionId];
    if (!ctx) {
      res.status(400).json({
        error: "Geçersiz karar adımı gönderildi.",
        details: `Invalid decisionId: ${decisionId}`,
        status: 400,
      });
      return;
    }

    const level =
      typeof body.level === "string" && VALID_LEVELS.has(body.level)
        ? body.level
        : "Yeni başladım";
    const role =
      typeof body.role === "string" && VALID_ROLES.has(body.role)
        ? body.role
        : "Nöbetçi yazılımcı";
    const goal =
      typeof body.goal === "string" && VALID_GOALS.has(body.goal)
        ? body.goal
        : "Mimari öğrenmek";

    const history: TutorMessage[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is TutorMessage =>
              typeof item === "object" &&
              item !== null &&
              ((item as TutorMessage).sender === "user" ||
                (item as TutorMessage).sender === "tutor") &&
              typeof (item as TutorMessage).text === "string" &&
              (item as TutorMessage).text.trim().length > 0
          )
          .slice(-6)
      : [];

    const latestMessage =
      typeof body.message === "string" ? body.message.trim() : undefined;

    const systemInstruction = buildSystemInstruction(ctx, level, role, goal);
    const userPrompt = formatConversationInput(
      ctx,
      level,
      history,
      latestMessage
    );

    const question = await callGeminiTutor(systemInstruction, userPrompt);
    res.json({ question });
  } catch (err: unknown) {
    const statusCandidate = getErrorStatus(err);
    const details = sanitizeErrorDetails(err);

    console.error("[/api/tutor error]", statusCandidate, details);

    if (statusCandidate === 400 || statusCandidate === 403) {
      res.status(statusCandidate).json({
        error:
          "Eğitmen servisine bağlanılamadı. Lütfen API anahtarınızı Settings > Secrets bölümünden kontrol edin.",
        details,
        status: statusCandidate,
      });
      return;
    }

    if (statusCandidate === 404) {
      res.status(404).json({
        error: "Eğitmen modeli bulunamadı. Lütfen daha sonra tekrar deneyin.",
        details,
        status: 404,
      });
      return;
    }

    if (statusCandidate === 429) {
      res.status(429).json({
        error:
          "Eğitmen servisi istek limitine ulaştı. Lütfen kısa bir süre sonra yeniden deneyin.",
        details,
        status: 429,
      });
      return;
    }

    res.status(502).json({
      error: "Eğitmen şu an soru üretemedi. Lütfen tekrar deneyin.",
      details,
      status: statusCandidate,
    });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const distPath = path.resolve(__dirname, "dist");

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Alarmlar Sustu sunucusu ${port} portunda çalışıyor.`);
  });
}

startServer().catch((err) => {
  console.error("Sunucu başlatılamadı:", err);
  process.exit(1);
});
