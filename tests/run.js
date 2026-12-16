"use strict";
const assert = require("assert");
const { DEFAULT_CONTENT, ACOTAR_ORDER, escapeHtml, isSafeUrl, goalPercent, normalizeContent } =
  require("../app.js");

let passed = 0;
function check(name, fn) { fn(); passed++; console.log("ok -", name); }

/* escape de HTML */
check("escapeHtml neutraliza tags e aspas", () => {
  assert.strictEqual(
    escapeHtml('<script>alert("x")</script> & \'oi\''),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;oi&#39;");
  assert.strictEqual(escapeHtml(null), "");
  assert.strictEqual(escapeHtml(121), "121");
});

/* validação de URL */
check("isSafeUrl aceita http/https e rejeita esquemas perigosos", () => {
  assert.strictEqual(isSafeUrl("https://www.instagram.com/rafa.readss"), true);
  assert.strictEqual(isSafeUrl("http://exemplo.com"), true);
  assert.strictEqual(isSafeUrl("javascript:alert(1)"), false);
  assert.strictEqual(isSafeUrl("data:text/html,<script>"), false);
  assert.strictEqual(isSafeUrl("//exemplo.com"), false);
  assert.strictEqual(isSafeUrl(""), false);
  assert.strictEqual(isSafeUrl(null), false);
  assert.strictEqual(isSafeUrl("mailto:rafareads.contato@gmail.com", true), true);
  assert.strictEqual(isSafeUrl("mailto:rafareads.contato@gmail.com"), false);
  assert.strictEqual(isSafeUrl("mailto:nao-e-email", true), false);
});

/* cálculo da meta */
check("goalPercent calcula e limita entre 0 e 100", () => {
  assert.strictEqual(goalPercent({ total: 20, read: 5 }), 25);
  assert.strictEqual(goalPercent({ total: 3, read: 1 }), 33);
  assert.strictEqual(goalPercent({ total: 10, read: 15 }), 100);
  assert.strictEqual(goalPercent({ total: 0, read: 0 }), 0);
  assert.strictEqual(goalPercent(null), 0);
  assert.strictEqual(goalPercent({ total: "12", read: "6" }), 50);
});

/* normalização / mescla com o padrão */
check("normalizeContent sem dados devolve o padrão completo", () => {
  const c = normalizeContent(null);
  assert.strictEqual(c.profile.handle, "@rafa.readss");
  assert.strictEqual(c.profile.followers, 1554);
  assert.strictEqual(c.books.length, DEFAULT_CONTENT.books.length);
  assert.deepStrictEqual(ACOTAR_ORDER.length, 5);
  assert.strictEqual(ACOTAR_ORDER[0], "Corte de Espinhos e Rosas");
  assert.strictEqual(ACOTAR_ORDER[4], "Corte de Chamas Prateadas");
});

check("normalizeContent mescla o salvo sobre o padrão", () => {
  const c = normalizeContent({
    profile: { followers: "2000", genres: "Fantasia, Romance" },
    goal: { total: 24, read: 6, current: "Corte de Névoa e Fúria" },
    books: [{ title: "Meu favorito", author: "Autora X", rating: "5", badge: "Favorito", comment: "Amei" }]
  });
  assert.strictEqual(c.profile.followers, 2000);          // salvo vence
  assert.strictEqual(c.profile.name, "Rafaela Rangel");   // ausente cai no padrão
  assert.deepStrictEqual(c.profile.genres, ["Fantasia", "Romance"]);
  assert.strictEqual(c.goal.total, 24);
  assert.strictEqual(goalPercent(c.goal), 25);
  assert.strictEqual(c.books.length, 1);
  assert.strictEqual(c.books[0].title, "Meu favorito");
  assert.strictEqual(c.links.length, DEFAULT_CONTENT.links.length); // lista ausente = padrão
});

check("normalizeContent respeita lista vazia salva e ignora lixo", () => {
  const c = normalizeContent({ reviews: [], links: "não é lista", profile: "lixo" });
  assert.deepStrictEqual(c.reviews, []);
  assert.strictEqual(c.links.length, DEFAULT_CONTENT.links.length);
  assert.strictEqual(c.profile.handle, "@rafa.readss");
  const c2 = normalizeContent({ books: [null, 42, { title: "Ok" }] });
  assert.strictEqual(c2.books.length, 1);
  assert.strictEqual(c2.books[0].author, "");
});

console.log("\n" + passed + " testes passaram ✅");
