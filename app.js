"use strict";
/* Rafa Reads — página pública + edição com login (Supabase Auth).
   Conteúdo padrão embutido como fallback; quando o Supabase está ligado,
   o conteúdo salvo na tabela site_content substitui o padrão. */

var ACOTAR_ORDER = [
  "Corte de Espinhos e Rosas",
  "Corte de Névoa e Fúria",
  "Corte de Asas e Ruína",
  "Corte de Gelo e Estrelas",
  "Corte de Chamas Prateadas"
];

var DEFAULT_CONTENT = {
  profile: {
    name: "Rafaela Rangel",
    handle: "@rafa.readss",
    tagline: "Um cantinho de leitura para se perder em outros mundos",
    bio: "Capixaba, estudante de farmácia e apaixonada por livros. Aqui compartilho minhas leituras de fantasia, suspense e romance, resenhas e a minha estante.",
    posts: 121,
    followers: 1554,
    following: 142,
    genres: ["Fantasia", "Suspense", "Romance"]
  },
  links: [
    { title: "Instagram", url: "https://www.instagram.com/rafa.readss", note: "Resenhas e bastidores de leitura" },
    { title: "Shopee — achadinhos", url: "https://collshp.com/rafareads?view=storefront", note: "Itens de leitura que eu indico" },
    { title: "Wishlist da Amazon", url: "https://www.amazon.com.br/hz/wishlist/ls/1MPPEBT8FAAHW?ref_=wl_share", note: "Livros que quero ler" },
    { title: "TikTok", url: "https://www.tiktok.com/@rafa.readsss", note: "Vídeos curtinhos de livros" },
    { title: "Livrim", url: "https://livrim.app/u/rafa.readss", note: "Minhas leituras por lá" }
  ],
  goal: { year: 2026, total: 0, read: 0, current: "Leitura atual a atualizar" },
  books: ACOTAR_ORDER.map(function (title, i) {
    return {
      title: title, author: "Sarah J. Maas", rating: "",
      badge: "ACOTAR • livro " + (i + 1),
      comment: "Nota e comentário a atualizar pela Rafaela."
    };
  }).concat([
    { title: "Favoritos de 2026 — a atualizar", author: "", rating: "", badge: "Favoritos",
      comment: "A Rafaela vai preencher aqui os favoritos do ano." },
    { title: "Corte Noturna / Velaris", author: "Sarah J. Maas", rating: "", badge: "Universo ACOTAR",
      comment: "Espaço para falar da Corte Noturna — a atualizar." }
  ]),
  reviews: [
    { title: "Resenha a atualizar", rating: "",
      text: "As resenhas da Rafaela vão aparecer aqui. Edite esta ou adicione novas na área de edição." }
  ],
  wishlist: [
    { title: "Wishlist da Amazon", store: "Amazon",
      url: "https://www.amazon.com.br/hz/wishlist/ls/1MPPEBT8FAAHW?ref_=wl_share",
      note: "Lista completa de desejos" },
    { title: "Achadinhos da Shopee", store: "Shopee",
      url: "https://collshp.com/rafareads?view=storefront",
      note: "Itens de leitura indicados" }
  ],
  partnerships: {
    text: "Quer divulgar seu livro ou produto literário para leitoras de fantasia, suspense e romance? Aceito parcerias de resenha, divulgação e recebidos. Me chama pelo e-mail abaixo ou pela DM do Instagram.",
    email: "rafareads.contato@gmail.com"
  }
};

/* ---------- funções puras (testáveis) ---------- */

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function isSafeUrl(url, allowMailto) {
  if (typeof url !== "string") return false;
  var trimmed = url.trim();
  if (!trimmed) return false;
  if (allowMailto && /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) return true;
  try {
    var parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (e) { return false; }
}

function toCount(value) {
  var n = parseInt(value, 10);
  return isNaN(n) || n < 0 ? 0 : n;
}

function goalPercent(goal) {
  if (!goal) return 0;
  var total = toCount(goal.total), read = toCount(goal.read);
  if (total <= 0) return 0;
  return Math.min(100, Math.round((read / total) * 100));
}

function asText(v, fallback) { return typeof v === "string" && v.trim() ? v : (fallback || ""); }

function normalizeList(list, fields, fallback) {
  if (!Array.isArray(list)) return JSON.parse(JSON.stringify(fallback));
  return list.filter(function (i) { return i && typeof i === "object"; }).map(function (item) {
    var out = {};
    fields.forEach(function (f) { out[f] = asText(item[f], ""); });
    return out;
  });
}

/* Mescla o conteúdo salvo sobre o padrão: campo ausente/inválido cai no padrão,
   listas salvas (mesmo vazias) são respeitadas. */
function normalizeContent(input) {
  var d = JSON.parse(JSON.stringify(DEFAULT_CONTENT));
  if (!input || typeof input !== "object") return d;
  var p = (input.profile && typeof input.profile === "object") ? input.profile : {};
  d.profile.name = asText(p.name, d.profile.name);
  d.profile.handle = asText(p.handle, d.profile.handle);
  d.profile.tagline = asText(p.tagline, d.profile.tagline);
  d.profile.bio = asText(p.bio, d.profile.bio);
  ["posts", "followers", "following"].forEach(function (k) {
    if (p[k] !== undefined && p[k] !== null && p[k] !== "") d.profile[k] = toCount(p[k]);
  });
  if (Array.isArray(p.genres)) {
    d.profile.genres = p.genres.map(function (g) { return asText(g, ""); }).filter(Boolean);
  } else if (typeof p.genres === "string" && p.genres.trim()) {
    d.profile.genres = p.genres.split(",").map(function (g) { return g.trim(); }).filter(Boolean);
  }
  d.links = normalizeList(input.links, ["title", "url", "note"], d.links);
  d.books = normalizeList(input.books, ["title", "author", "rating", "badge", "comment"], d.books);
  d.reviews = normalizeList(input.reviews, ["title", "rating", "text"], d.reviews);
  d.wishlist = normalizeList(input.wishlist, ["title", "store", "url", "note"], d.wishlist);
  var g = (input.goal && typeof input.goal === "object") ? input.goal : {};
  if (g.year) d.goal.year = toCount(g.year) || d.goal.year;
  if (g.total !== undefined) d.goal.total = toCount(g.total);
  if (g.read !== undefined) d.goal.read = toCount(g.read);
  d.goal.current = asText(g.current, d.goal.current);
  var pa = (input.partnerships && typeof input.partnerships === "object") ? input.partnerships : {};
  d.partnerships.text = asText(pa.text, d.partnerships.text);
  d.partnerships.email = asText(pa.email, d.partnerships.email);
  return d;
}

function formatNumber(n) {
  return toCount(n).toLocaleString("pt-BR");
}

/* ---------- navegador ---------- */

if (typeof document !== "undefined") {
  var cfg = window.RAFA_READS_CONFIG || {};
  var configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    cfg.SUPABASE_URL.indexOf("COLE_AQUI") !== 0 &&
    cfg.SUPABASE_ANON_KEY.indexOf("COLE_AQUI") !== 0;
  var sb = (configured && window.supabase)
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  var content = normalizeContent(null);
  var draft = null;
  var user = null;

  var $ = function (id) { return document.getElementById(id); };

  function stars(rating) {
    return rating ? '<p class="rating">★ ' + escapeHtml(rating) + "</p>" : "";
  }

  function renderPublic() {
    var p = content.profile, goal = content.goal, pct = goalPercent(goal);
    var html = "";

    html += '<section class="hero"><div class="avatar" aria-hidden="true">📖</div>' +
      "<h1>" + escapeHtml(p.name) + "</h1>" +
      '<p class="handle">' + escapeHtml(p.handle) + "</p>" +
      '<p class="tagline">' + escapeHtml(p.tagline) + "</p>" +
      '<p class="bio">' + escapeHtml(p.bio) + "</p>" +
      '<div class="stats">' +
        "<div><strong>" + formatNumber(p.posts) + "</strong><span>publicações</span></div>" +
        "<div><strong>" + formatNumber(p.followers) + "</strong><span>seguidores</span></div>" +
        "<div><strong>" + formatNumber(p.following) + "</strong><span>seguindo</span></div>" +
      "</div>" +
      '<div class="chips">' + p.genres.map(function (g) {
        return '<span class="chip">' + escapeHtml(g) + "</span>";
      }).join("") + "</div>";

    html += '<div class="links">' + content.links.filter(function (l) {
      return l.title && isSafeUrl(l.url, true);
    }).map(function (l) {
      return '<a class="link-card" href="' + escapeHtml(l.url) + '" target="_blank" rel="noopener noreferrer">' +
        "<span>" + escapeHtml(l.title) +
        (l.note ? "<small>" + escapeHtml(l.note) + "</small>" : "") + "</span><span aria-hidden=\"true\">→</span></a>";
    }).join("") + "</div></section>";

    html += '<section class="block"><div class="goal"><h2>Meta de leitura ' + escapeHtml(goal.year) + "</h2>" +
      (goal.total > 0
        ? "<p><strong>" + goal.read + " de " + goal.total + " livros</strong> lidos (" + pct + "%)</p>"
        : "<p>Meta do ano a definir — em breve por aqui. 💭</p>") +
      '<div class="progress"><div style="width:' + pct + '%"></div></div>' +
      "<p>Lendo agora: <strong>" + escapeHtml(goal.current) + "</strong></p></div></section>";

    html += '<section class="block" id="estante"><h2>Minha estante</h2>' +
      '<p class="section-sub">Os livros que moram no meu coração (e os que estão na fila).</p><div class="grid">' +
      content.books.map(function (b) {
        return '<article class="card">' +
          (b.badge ? '<span class="badge">' + escapeHtml(b.badge) + "</span>" : "") +
          "<h3>" + escapeHtml(b.title) + "</h3>" +
          (b.author ? '<p class="muted">de ' + escapeHtml(b.author) + "</p>" : "") +
          stars(b.rating) +
          (b.comment ? "<p>" + escapeHtml(b.comment) + "</p>" : "") + "</article>";
      }).join("") + "</div></section>";

    html += '<section class="block"><h2>Ordem de leitura — ACOTAR</h2>' +
      '<p class="section-sub">Série Corte de Espinhos e Rosas, de Sarah J. Maas. Leia nesta ordem:</p><ol class="order">' +
      ACOTAR_ORDER.map(function (t) { return "<li><span>" + escapeHtml(t) + "</span></li>"; }).join("") +
      "</ol></section>";

    html += '<section class="block" id="resenhas"><h2>Resenhas</h2>' +
      '<p class="section-sub">O que eu achei das minhas leituras, sem spoiler.</p><div class="grid">' +
      content.reviews.map(function (r) {
        return '<article class="card"><h3>' + escapeHtml(r.title) + "</h3>" + stars(r.rating) +
          "<p>" + escapeHtml(r.text) + "</p></article>";
      }).join("") + "</div></section>";

    html += '<section class="block" id="wishlist"><h2>Wishlist</h2>' +
      '<p class="section-sub">Livros e itens de leitura que estão na minha lista de desejos.</p><div class="grid">' +
      content.wishlist.map(function (w) {
        var link = isSafeUrl(w.url) ?
          '<p><a href="' + escapeHtml(w.url) + '" target="_blank" rel="noopener noreferrer">Ver na ' +
          escapeHtml(w.store || "loja") + " →</a></p>" : "";
        return '<article class="card">' +
          (w.store ? '<span class="badge">' + escapeHtml(w.store) + "</span>" : "") +
          "<h3>" + escapeHtml(w.title) + "</h3>" +
          (w.note ? "<p>" + escapeHtml(w.note) + "</p>" : "") + link + "</article>";
      }).join("") + "</div></section>";

    var email = content.partnerships.email;
    html += '<section class="block partnerships"><h2>Parcerias</h2>' +
      '<p class="section-sub">' + escapeHtml(content.partnerships.text) + "</p>" +
      (email && isSafeUrl("mailto:" + email, true)
        ? '<a class="btn btn-primary" href="mailto:' + escapeHtml(email) + '">✉️ ' + escapeHtml(email) + "</a>"
        : "") + "</section>";

    html += '<section class="block" id="quiz"><h2>Quiz: qual livro combina com você?</h2>' +
      '<p class="section-sub">Responda 3 perguntinhas e receba uma indicação.</p><div class="quiz">' +
      quizQuestion("q1", "1. Seu fim de semana perfeito é…", [
        ["fantasia", "Explorar um reino mágico cheio de criaturas"],
        ["suspense", "Maratonar um mistério cheio de reviravoltas"],
        ["romance", "Um café quentinho e uma história de amor"]
      ]) +
      quizQuestion("q2", "2. Você prefere uma história com…", [
        ["fantasia", "Mundos inventados, magia e batalhas épicas"],
        ["suspense", "Segredos, tensão e um final imprevisível"],
        ["romance", "Casal com química e coração quentinho"]
      ]) +
      quizQuestion("q3", "3. Escolha um cenário:", [
        ["fantasia", "Uma corte feérica sob as estrelas ✨"],
        ["suspense", "Uma cidade pequena onde ninguém é inocente"],
        ["romance", "Uma livraria aconchegante numa tarde de chuva"]
      ]) +
      '<button id="quizBtn" class="btn btn-primary btn-block" type="button">Ver minha indicação</button>' +
      '<div id="quizResult"></div></div></section>';

    $("app").innerHTML = html;
    $("quizBtn").addEventListener("click", showQuizResult);
  }

  function quizQuestion(name, legend, options) {
    return "<fieldset><legend>" + escapeHtml(legend) + "</legend>" + options.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"> ' + escapeHtml(o[1]) + "</label>";
    }).join("") + "</fieldset>";
  }

  function showQuizResult() {
    var scores = { fantasia: 0, suspense: 0, romance: 0 }, answered = 0;
    ["q1", "q2", "q3"].forEach(function (q) {
      var picked = document.querySelector('input[name="' + q + '"]:checked');
      if (picked) { scores[picked.value]++; answered++; }
    });
    var box = $("quizResult");
    if (answered < 3) {
      box.innerHTML = '<p class="quiz-result">Responde as 3 perguntinhas pra eu te indicar um livro. 💭</p>';
      return;
    }
    var winner = Object.keys(scores).sort(function (a, b) { return scores[b] - scores[a]; })[0];
    var text = {
      fantasia: "Sua vibe é <strong>fantasia</strong>! Comece pela série ACOTAR — a ordem de leitura está aqui na página, na seção da estante. 🌙",
      suspense: "Sua vibe é <strong>suspense</strong>! Fica de olho nas resenhas aqui da página, que sempre tem um mistério novo por lá. 🔍",
      romance: "Sua vibe é <strong>romance</strong>! Dá uma olhada na estante e nas resenhas para achar sua próxima história de amor. 💗"
    }[winner];
    box.innerHTML = '<p class="quiz-result">' + text + "</p>";
  }

  /* ---------- editor ---------- */

  function field(label, path, value, type) {
    return "<label>" + escapeHtml(label) + '<input data-path="' + path + '" type="' + (type || "text") +
      '" value="' + escapeHtml(value) + '"></label>';
  }
  function area(label, path, value) {
    return "<label>" + escapeHtml(label) + '<textarea data-path="' + path + '">' +
      escapeHtml(value) + "</textarea></label>";
  }
  function itemField(label, list, index, key, value, isArea) {
    var attrs = 'data-list="' + list + '" data-index="' + index + '" data-key="' + key + '"';
    return "<label>" + escapeHtml(label) + (isArea
      ? "<textarea " + attrs + ">" + escapeHtml(value) + "</textarea>"
      : '<input type="text" ' + attrs + ' value="' + escapeHtml(value) + '">') + "</label>";
  }
  function listEditor(list, items, title, fields) {
    var html = "<fieldset><legend>" + escapeHtml(title) + "</legend>";
    items.forEach(function (item, i) {
      html += '<div class="item-box"><div class="item-head"><strong>' +
        escapeHtml(item.title || ("Item " + (i + 1))) + "</strong>" +
        '<button type="button" class="btn btn-ghost btn-small" data-remove="' + list + '" data-index="' + i +
        '">Remover</button></div>';
      fields.forEach(function (f) {
        html += itemField(f[1], list, i, f[0], item[f[0]] || "", f[2]);
      });
      html += "</div>";
    });
    html += '<button type="button" class="btn btn-ghost btn-small" data-add="' + list + '">+ Adicionar</button></fieldset>';
    return html;
  }

  function renderEditor() {
    var d = draft, p = d.profile;
    $("editorForm").innerHTML =
      "<fieldset><legend>Perfil</legend>" +
        '<div class="row2">' + field("Nome", "profile.name", p.name) +
        field("Handle", "profile.handle", p.handle) + "</div>" +
        field("Linha de apresentação", "profile.tagline", p.tagline) +
        area("Bio", "profile.bio", p.bio) +
        '<div class="row2">' + field("Publicações", "profile.posts", p.posts, "number") +
        field("Seguidores", "profile.followers", p.followers, "number") + "</div>" +
        field("Gêneros (separados por vírgula)", "profile.genres", p.genres.join(", ")) +
      "</fieldset>" +
      listEditor("links", d.links, "Links", [["title", "Título"], ["url", "URL (https://…)"], ["note", "Descrição curta"]]) +
      "<fieldset><legend>Meta de leitura</legend>" +
        '<div class="row2">' + field("Ano", "goal.year", d.goal.year, "number") +
        field("Total de livros da meta", "goal.total", d.goal.total, "number") + "</div>" +
        '<div class="row2">' + field("Livros já lidos", "goal.read", d.goal.read, "number") +
        field("Leitura atual", "goal.current", d.goal.current) + "</div>" +
      "</fieldset>" +
      listEditor("books", d.books, "Estante / livros", [
        ["title", "Título"], ["author", "Autor(a)"], ["rating", "Nota (ex.: 5 ou 4,5)"],
        ["badge", "Selo/status (ex.: Favorito, Lendo, ACOTAR • livro 1)"], ["comment", "Comentário", true]
      ]) +
      listEditor("reviews", d.reviews, "Resenhas", [
        ["title", "Título do livro"], ["rating", "Nota (ex.: 5 ou 4,5)"], ["text", "Texto da resenha", true]
      ]) +
      listEditor("wishlist", d.wishlist, "Wishlist", [
        ["title", "Título"], ["store", "Loja"], ["url", "URL (https://…)"], ["note", "Observação"]
      ]) +
      "<fieldset><legend>Parcerias</legend>" +
        area("Texto de parcerias", "partnerships.text", d.partnerships.text) +
        field("E-mail de contato", "partnerships.email", d.partnerships.email, "email") +
      "</fieldset>";

    Array.prototype.forEach.call(document.querySelectorAll("[data-add]"), function (btn) {
      btn.addEventListener("click", function () {
        collectDraft();
        var list = btn.getAttribute("data-add");
        var blank = { links: { title: "", url: "", note: "" },
          books: { title: "", author: "", rating: "", badge: "", comment: "" },
          reviews: { title: "", rating: "", text: "" },
          wishlist: { title: "", store: "", url: "", note: "" } }[list];
        draft[list].push(blank);
        renderEditor(); setEditorStatus("Item adicionado — preencha e salve.", "");
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-remove]"), function (btn) {
      btn.addEventListener("click", function () {
        collectDraft();
        draft[btn.getAttribute("data-remove")].splice(parseInt(btn.getAttribute("data-index"), 10), 1);
        renderEditor(); setEditorStatus("Item removido — salve para valer na página.", "");
      });
    });
  }

  function setByPath(obj, path, value) {
    var parts = path.split("."), target = obj;
    for (var i = 0; i < parts.length - 1; i++) target = target[parts[i]];
    target[parts[parts.length - 1]] = value;
  }

  function collectDraft() {
    if (!draft) draft = JSON.parse(JSON.stringify(content));
    Array.prototype.forEach.call(document.querySelectorAll("[data-path]"), function (input) {
      setByPath(draft, input.getAttribute("data-path"), input.value);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-list]"), function (input) {
      var list = input.getAttribute("data-list"), idx = parseInt(input.getAttribute("data-index"), 10);
      if (draft[list][idx]) draft[list][idx][input.getAttribute("data-key")] = input.value;
    });
    draft = normalizeContent(draft);
    return draft;
  }

  function setEditorStatus(msg, kind) {
    var el = $("editorStatus");
    el.textContent = msg; el.className = "status " + (kind || "");
  }
  function setLoginStatus(msg, kind) {
    var el = $("loginStatus");
    el.textContent = msg; el.className = "status " + (kind || "");
  }
  function setPasswordStatus(msg, kind) {
    var el = $("passwordStatus");
    el.textContent = msg; el.className = "status " + (kind || "");
  }
  function clearPasswordFields() {
    $("newPassword").value = "";
    $("confirmPassword").value = "";
  }

  function openEditor() {
    draft = JSON.parse(JSON.stringify(content));
    renderEditor();
    $("editor").hidden = false;
    $("editor").scrollIntoView({ behavior: "smooth" });
  }

  function updateAuthUi() {
    $("logoutBtn").hidden = !user;
    $("editBtn").textContent = user ? "Editar página" : "Editar";
    if (!user) $("editor").hidden = true;
  }

  /* ---------- eventos ---------- */

  $("editBtn").addEventListener("click", function () {
    if (!sb) {
      $("loginHint").textContent = "A edição ainda não está ligada: falta preencher o config.js com a Project URL e a anon key do Supabase (passo a passo no README). Nada foi salvo.";
      setLoginStatus("", "");
      $("loginModal").hidden = false;
      return;
    }
    if (user) { openEditor(); return; }
    $("loginHint").textContent = "Use o e-mail e a senha criados no Supabase. Não há cadastro público nesta página.";
    setLoginStatus("", "");
    $("loginModal").hidden = false;
    $("loginEmail").focus();
  });
  $("closeLoginBtn").addEventListener("click", function () { $("loginModal").hidden = true; });
  $("loginModal").addEventListener("click", function (e) {
    if (e.target === $("loginModal")) $("loginModal").hidden = true;
  });
  $("closeEditorBtn").addEventListener("click", function () {
    clearPasswordFields();
    setPasswordStatus("", "");
    $("editor").hidden = true;
  });

  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!sb) {
      setLoginStatus("Falta ligar o Supabase no config.js antes de entrar. Veja o README.", "err");
      return;
    }
    setLoginStatus("Entrando…", "");
    sb.auth.signInWithPassword({
      email: $("loginEmail").value.trim(),
      password: $("loginPassword").value
    }).then(function (res) {
      if (res.error) {
        setLoginStatus("Não consegui entrar: confira o e-mail e a senha. (" + res.error.message + ")", "err");
        return;
      }
      user = res.data.user;
      $("loginPassword").value = "";
      $("loginModal").hidden = true;
      updateAuthUi();
      openEditor();
      setEditorStatus("Você entrou! Edite e toque em Salvar alterações. 💗", "ok");
    }).catch(function () {
      setLoginStatus("Algo deu errado ao entrar. Tente de novo.", "err");
    });
  });

  $("logoutBtn").addEventListener("click", function () {
    if (!sb) return;
    clearPasswordFields();
    setPasswordStatus("", "");
    sb.auth.signOut().then(function () {
      user = null; draft = null; updateAuthUi();
    });
  });

  $("passwordForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!sb || !user) {
      setPasswordStatus("Você precisa entrar com login e senha para trocar a senha.", "err");
      return;
    }
    var newPassword = $("newPassword").value;
    if (newPassword.length < 8) {
      setPasswordStatus("A nova senha precisa ter pelo menos 8 caracteres.", "err");
      return;
    }
    if (newPassword !== $("confirmPassword").value) {
      setPasswordStatus("A confirmação não bate com a nova senha. Confira e tente de novo.", "err");
      return;
    }
    var btn = $("changePasswordBtn");
    btn.disabled = true;
    setPasswordStatus("Trocando a senha…", "");
    sb.auth.updateUser({ password: newPassword }).then(function (res) {
      btn.disabled = false;
      if (res.error) {
        setPasswordStatus("Não consegui trocar a senha: " + res.error.message, "err");
        return;
      }
      clearPasswordFields();
      setPasswordStatus("Senha trocada! Da próxima vez, entre com a nova senha. 💗", "ok");
    }).catch(function () {
      btn.disabled = false;
      setPasswordStatus("Algo deu errado ao trocar a senha. Tente de novo.", "err");
    });
  });

  $("saveBtn").addEventListener("click", function () {
    if (!sb || !user) {
      setEditorStatus("Você precisa entrar com login e senha para salvar.", "err");
      return;
    }
    var data = collectDraft();
    var invalid = [];
    data.links.forEach(function (l) { if (l.url && !isSafeUrl(l.url, true)) invalid.push(l.title || l.url); });
    data.wishlist.forEach(function (w) { if (w.url && !isSafeUrl(w.url)) invalid.push(w.title || w.url); });
    if (invalid.length) {
      setEditorStatus("URL inválida em: " + invalid.join(", ") + ". Use endereços começando com https://", "err");
      return;
    }
    if (data.partnerships.email && !isSafeUrl("mailto:" + data.partnerships.email, true)) {
      setEditorStatus("O e-mail de contato parece inválido. Confira e tente de novo.", "err");
      return;
    }
    setEditorStatus("Salvando…", "");
    sb.from("site_content").upsert({
      id: "main", data: data, updated_at: new Date().toISOString()
    }).then(function (res) {
      if (res.error) {
        setEditorStatus("Não consegui salvar: " + res.error.message, "err");
        return;
      }
      content = data;
      draft = JSON.parse(JSON.stringify(content));
      renderPublic(); renderEditor();
      setEditorStatus("Salvo! A página pública já está atualizada. ✨", "ok");
    }).catch(function () {
      setEditorStatus("Algo deu errado ao salvar. Tente de novo.", "err");
    });
  });

  /* ---------- início ---------- */

  renderPublic();
  updateAuthUi();

  if (sb) {
    sb.from("site_content").select("data").eq("id", "main").maybeSingle()
      .then(function (res) {
        if (!res.error && res.data && res.data.data) {
          content = normalizeContent(res.data.data);
          renderPublic();
        }
      }).catch(function () { /* mantém o conteúdo padrão */ });

    sb.auth.getSession().then(function (res) {
      user = (res.data.session && res.data.session.user) || null;
      updateAuthUi();
    }).catch(function () {});
    sb.auth.onAuthStateChange(function (_event, session) {
      user = (session && session.user) || null;
      updateAuthUi();
    });
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    DEFAULT_CONTENT: DEFAULT_CONTENT, ACOTAR_ORDER: ACOTAR_ORDER,
    escapeHtml: escapeHtml, isSafeUrl: isSafeUrl, goalPercent: goalPercent,
    normalizeContent: normalizeContent, formatNumber: formatNumber
  };
}
