// Demo videosu (60-90 sn): AYNI sahnede (Karar 2) iki oyuncu, modelin iki farklı kararı.
// Çalıştırma:  npx cypress run --spec cypress/e2e/demo.cy.js
// Video:       cypress/videos/demo.cy.js.mp4
//
// Oyuncu A (temkinli): Karar 1'de 2 ipucu alır, A seçer  -> Karar 2'de risk düşük, uygulama değişmez.
// Oyuncu B (aceleci):  Karar 1'de ipucu almaz, hızlıca B  -> Karar 2'de risk yüksek, uyarı + eğitmen sorusu.

function altyazi(metin) {
  cy.document().then((doc) => {
    let el = doc.getElementById("demo-altyazi");
    if (!el) {
      el = doc.createElement("div");
      el.id = "demo-altyazi";
      el.style.cssText =
        "position:fixed;left:0;right:0;bottom:0;z-index:99999;padding:14px 18px;" +
        "background:#F97316;color:#0A122A;font:600 18px sans-serif;text-align:center";
      doc.body.appendChild(el);
    }
    el.textContent = metin;
  });
}

function kurulumYap() {
  cy.contains("Yeni başladım").click();
  cy.wait(500);
  cy.contains("Nöbetçi yazılımcı").click();
  cy.wait(500);
  cy.contains("Mimari öğrenmek").click();
  cy.wait(500);
  cy.get('[data-testid="setup-start"]').click();
}

function risk2Bekle() {
  // Karar 2 için model riskini konsol günlüğünden yakala ve altyazıya yaz
  cy.window({ timeout: 20000 }).should((win) => {
    expect(win.__risk && win.__risk.n).to.eq(2);
  });
  return cy.window().then((win) => win.__risk.p);
}

describe("Demo: aynı sahnede iki oyuncu, modelin iki farklı kararı", { viewportWidth: 1280, viewportHeight: 800 }, () => {
  it("Oyuncu A düşük risk, Oyuncu B yüksek risk", () => {
    cy.visit("/", {
      onBeforeLoad(win) {
        const asil = win.console.info.bind(win.console);
        win.console.info = (...a) => {
          if (a[0] === "[Model] karar") {
            win.__risk = { n: Number(a[1]), p: Number(a[3]) };
          }
          asil(...a);
        };
      },
    });
    cy.wait(1000);
    altyazi("Alarmlar Sustu v2: oyuncu davranışına göre risk tahmini yapan küçük bir ONNX modeli");
    cy.wait(7000);

    // ---------- Oyuncu A ----------
    altyazi("Oyuncu A (temkinli): Karar 1'de ipucu alır, sonra A'yı seçer");
    kurulumYap();
    cy.get('[data-testid="hint-button"]').click();
    cy.wait(1500);
    cy.get('[data-testid="hint-button"]').click();
    cy.wait(7000);
    cy.get('[data-testid="choice-a"]').click();
    cy.wait(2500);
    cy.get('[data-testid="continue-button"]').click();
    risk2Bekle().then((p) => {
      altyazi(`Karar 2, Oyuncu A: model riski %${Math.round(p * 100)} (eşik %50 altı) -> uygulama davranışı değişmez`);
    });
    cy.get('[data-testid="model-notu"]').should("not.exist");
    cy.wait(11000);

    // ---------- Oyuncu B ----------
    cy.window().then((win) => {
      win.__risk = null;
    });
    cy.contains("button", "Baştan al").click();
    altyazi("Oyuncu B (aceleci): aynı sahne, Karar 1'de ipucu almaz ve hemen B'yi seçer");
    cy.wait(2500);
    kurulumYap();
    cy.wait(1500);
    cy.get('[data-testid="choice-b"]').click();
    cy.wait(2500);
    cy.get('[data-testid="continue-button"]').click();
    risk2Bekle().then((p) => {
      altyazi(`Karar 2, Oyuncu B: model riski %${Math.round(p * 100)} (eşik %50 üstü) -> uyarı çıkar, eğitmen soru sorar`);
    });
    cy.get('[data-testid="model-notu"]', { timeout: 20000 }).should("be.visible");
    cy.wait(12000);
    altyazi("Aynı sahne, aynı model: iki farklı davranış. Model yüklenemezse uygulama v1 kurallarına döner.");
    cy.wait(6000);
  });
});