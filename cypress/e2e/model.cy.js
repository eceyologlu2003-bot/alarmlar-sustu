// v2 testleri: (a) diferansiyel/parite testi, (b) model davranışı.
// Regresyon testi: geçen haftanın cypress/e2e/alarmlar.cy.js dosyası DEĞİŞTİRİLMEDEN
// yeni model devredeyken de geçmelidir (npx cypress run, ikisi birlikte koşar).

const parite = require("../../tests/parite.json");

const B1 = "Servisi yeniden başlatıp bekle";

function baslat(seviye) {
  cy.visit("/");
  cy.contains(seviye).click();
  cy.contains("Nöbetçi yazılımcı").click();
  cy.contains("Mimari öğrenmek").click();
  cy.get('[data-testid="setup-start"]').click();
}

describe("Diferansiyel test: Python Oracle ile uygulamadaki ONNX aynı sonucu verir", () => {
  parite.ornekler.forEach((ornek, i) => {
    it(`referans girdi ${i + 1}: |uygulama - python| < ${parite.tolerans}`, () => {
      cy.visit("/?tani=1");
      cy.get('[data-cy="durum"]', { timeout: 30000 }).should("contain", "Hazır");
      Object.entries(ornek.girdi).forEach(([ad, deger]) => {
        cy.get(`[data-cy="in-${ad}"]`).clear().type(String(deger));
      });
      cy.get('[data-cy="tahmin"]').click();
      cy.get('[data-cy="p"]')
        .should("not.have.text", "")
        .invoke("text")
        .then((metin) => {
          const uygulamaP = parseFloat(metin);
          expect(Math.abs(uygulamaP - ornek.p)).to.be.lessThan(parite.tolerans);
        });
    });
  });
});

describe("Model davranışı (kabul örnekleri 6, 7, 8)", () => {
  it("7. Düşük risk: 1. kararda 'Deneyimliyim' geri sayım görür, model notu yok", () => {
    baslat("Deneyimliyim");
    cy.get('[data-testid="decision-timer"]').should("be.visible");
    cy.wait(2000);
    cy.get('[data-testid="model-notu"]').should("not.exist");
  });

  it("6. Yüksek risk: hızlı B sonrası 2. kararda geri sayım kalkar", () => {
    baslat("Deneyimliyim");
    cy.get('[data-testid="decision-timer"]').should("be.visible");
    cy.contains(B1).click();
    cy.get('[data-testid="continue-button"]').click();
    cy.get('[data-testid="model-notu"]', { timeout: 30000 }).should("be.visible");
    cy.get('[data-testid="decision-timer"]').should("not.exist");
  });

  it("8. Model yüklenemezse v1 kurallarına döner, oyun çalışır", () => {
    cy.intercept({ hostname: "huggingface.co" }, { statusCode: 500, body: "hata" });
    baslat("Deneyimliyim");
    cy.get('[data-testid="decision-timer"]').should("be.visible");
    cy.contains(B1).click();
    cy.get('[data-testid="continue-button"]').click();
    cy.wait(4000);
    cy.get('[data-testid="decision-timer"]').should("be.visible");
    cy.get('[data-testid="model-notu"]').should("not.exist");
  });
});