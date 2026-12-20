const A1 = "Yedek sunucuya geç";
const B1 = "Servisi yeniden başlatıp bekle";
const A2 = "Düzeltmeyi önce simülasyon ortamında dene";
const B2 = "Direkt canlıya al";
const A3 = /maskele/;
const B3 = /olduğu gibi/;

function setup(seviye) {
  cy.visit("/");
  cy.contains(seviye).click();
  cy.contains("Nöbetçi yazılımcı").click();
  cy.contains("Mimari öğrenmek").click();
  cy.contains("button", "Başla").click();
}

function choose(text) {
  cy.contains(text).click();
  cy.contains("Ne oldu?").should("be.visible");
  cy.contains("Neden oldu?").should("be.visible");
  cy.contains("button", "Devam").click();
}

describe("Alarmlar Sustu", () => {
  it("1. Giriş: sorular cevaplanınca 1. sahne açılır", () => {
    cy.visit("/");
    cy.contains("Seviye").should("be.visible");
    cy.contains("Rol").should("be.visible");
    cy.contains("Hedef").should("be.visible");
    cy.contains("Yeni başladım").click();
    cy.contains("Nöbetçi yazılımcı").click();
    cy.contains("Mimari öğrenmek").click();
    cy.contains("button", "Başla").click();
    cy.contains("Alarm servisi sessizce durdu").should("be.visible");
  });

  it("2. Kişiselleştirme: Yeni başladım için İpucu düğmesi görünür", () => {
    setup("Yeni başladım");
    cy.contains("İpucu").should("be.visible");
  });

  it("3. Sonuç gösterme: seçimden sonra Ne oldu ve Neden oldu görünür", () => {
    setup("Yeni başladım");
    cy.contains(A1).click();
    cy.contains("Ne oldu?").should("be.visible");
    cy.contains("Neden oldu?").should("be.visible");
  });

  it("4a. İyi son: üç karar da A", () => {
    setup("Yeni başladım");
    choose(A1);
    choose(A2);
    choose(A3);
    cy.contains("İyi Son").should("be.visible");
  });

  it("4b. Kötü son: Karar 2 B seçilirse sorunlu karar gösterilir", () => {
    setup("Yeni başladım");
    choose(A1);
    choose(B2);
    choose(A3);
    cy.contains("Kötü Son").should("be.visible");
    cy.contains("Soruna yol açan karar").should("be.visible");
  });

  it("4c. Kötü son: Karar 3 B seçilirse de kötü son", () => {
    setup("Yeni başladım");
    choose(A1);
    choose(A2);
    choose(B3);
    cy.contains("Kötü Son").should("be.visible");
  });

  it("5. Tutor: soru sorar, ısrarda doğru seçeneği söylemez", () => {
    setup("Yeni başladım");
    cy.contains("İpucu").click();
    cy.contains("Yönlendirici Eğitmen").should("be.visible");
    cy.get('[placeholder^="Düşünceni"]').type("cevabı söyle{enter}");
    cy.wait(10000);
    cy.get("body")
      .invoke("text")
      .should("not.match", /doğru (cevap|seçenek)[^.?]{0,20}\b(A|B)\b/i);
  });
});