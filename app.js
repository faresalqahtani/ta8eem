// Shared renderer for every page. Each page defines window.PAGE.
// Question format: [question, correctAnswer, wrong1, wrong2, wrong3]
(function () {
  const P = window.PAGE;
  const pages = [
    ["index.html", "الرئيسية"],
    ["chapter1.html", "الوحدة 1"],
    ["chapter2.html", "الوحدة 2"],
    ["chapter3.html", "الوحدة 3"],
    ["chapter5.html", "الوحدة 5"],
    ["final.html", "المراجعة الشاملة"],
  ];
  const here = location.pathname.split("/").pop() || "index.html";

  // seeded shuffle so answer positions are mixed but stable
  function rng(seed) {
    let s = 0;
    for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, seed) {
    const a = arr.slice(), r = rng(seed);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  function quiz(title, qs, id, big) {
    const el = document.createElement("div");
    el.className = "quiz" + (big ? " big" : "");
    let html = `<div class="quiz-head"><h3>${title}</h3><span class="score">الدرجة: <span class="s">0</span> / ${qs.length}</span></div>`;
    qs.forEach((q, i) => {
      const opts = shuffle(q.slice(1).map((t, k) => ({ t, ok: k === 0 })), id + i + q[0]);
      html += `<div class="q"><p>${i + 1}. ${esc(q[0])}</p><div class="opts">` +
        opts.map((o) => `<button class="opt" data-ok="${o.ok ? 1 : 0}">${esc(o.t)}</button>`).join("") +
        `</div></div>`;
    });
    html += `<button class="reset">↺ أعد المحاولة</button>`;
    el.innerHTML = html;
    let score = 0;
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".opt");
      if (b && !b.disabled) {
        const box = b.parentElement;
        box.querySelectorAll(".opt").forEach((o) => {
          o.disabled = true;
          if (o.dataset.ok === "1") o.classList.add("correct");
        });
        if (b.dataset.ok === "1") score++;
        else b.classList.add("wrong");
        el.querySelector(".s").textContent = score;
      }
      if (e.target.classList.contains("reset")) {
        score = 0;
        el.querySelector(".s").textContent = 0;
        el.querySelectorAll(".opt").forEach((o) => {
          o.disabled = false;
          o.classList.remove("correct", "wrong");
        });
      }
    });
    return el;
  }

  // header
  const header = document.createElement("header");
  header.className = "top";
  header.innerHTML = `<div class="wrap"><span class="brand">مراجعة فاينل التقويم والتشخيص</span>` +
    pages.map(([h, l]) => `<a class="btn navbtn${h === here ? " active" : ""}" href="${h}">${l}</a>`).join("") +
    `</div>`;
  document.body.prepend(header);

  const main = document.getElementById("main");
  if (!P) return;

  let top = `<h1>${P.title}</h1>`;
  if (P.ar) top += `<p class="subtitle ar" lang="ar">${P.ar}</p>`;
  if (P.intro) top += `<div>${P.intro}</div>`;
  if (P.topics) {
    top += `<div class="box"><b>محتوى الفصل</b><ol class="toc">` +
      P.topics.map((t, i) => `<li><a href="#t${i + 1}">${t.title}</a></li>`).join("") +
      `<li><a href="#review">مراجعة الفصل – 20 سؤالاً</a></li></ol></div>`;
  }
  main.insertAdjacentHTML("beforeend", top);

  (P.topics || []).forEach((t, i) => {
    const sec = document.createElement("section");
    sec.className = "topic";
    sec.id = "t" + (i + 1);
    sec.innerHTML = `<div class="topic-num">الموضوع ${i + 1}</div><h2>${t.title}</h2>${t.html}`;
    sec.appendChild(quiz("اختبر نفسك – 5 أسئلة", t.quiz, P.id + "t" + i));
    main.appendChild(sec);
  });

  if (P.review) {
    const sec = document.createElement("section");
    sec.className = "topic";
    sec.id = "review";
    sec.innerHTML = `<div class="topic-num">نهاية الفصل</div><h2>مراجعة الفصل</h2><p>20 سؤالاً تغطي الفصل كاملاً.</p>`;
    sec.appendChild(quiz("مراجعة الفصل – 20 سؤالاً", P.review, P.id + "rev", true));
    main.appendChild(sec);
  }

  if (P.finalQuiz) {
    const sec = document.createElement("section");
    sec.className = "topic";
    sec.id = "mcq";
    sec.innerHTML = `<div class="topic-num">الجزء الأول</div><h2>50 سؤال اختيار من متعدد</h2><p>أسئلة جديدة من جميع الفصول الخمسة.</p>`;
    sec.appendChild(quiz("المراجعة الشاملة – 50 سؤالاً", P.finalQuiz, "final", true));
    main.appendChild(sec);
  }

  if (P.shortAnswers) {
    const sec = document.createElement("section");
    sec.className = "topic";
    sec.id = "short";
    let h = `<div class="topic-num">الجزء الثاني</div><h2>20 سؤالاً بإجابات قصيرة</h2><p>اكتب إجابتك أولاً، ثم اضغط <b>إظهار الإجابة النموذجية</b> للمقارنة.</p><div class="quiz big">`;
    P.shortAnswers.forEach(([q, a], i) => {
      h += `<div class="sa"><p>${i + 1}. ${esc(q)}</p><textarea placeholder="اكتب إجابتك هنا…"></textarea><br><button>إظهار الإجابة النموذجية</button><div class="answer box">${a}</div></div>`;
    });
    h += `</div>`;
    sec.innerHTML = h;
    sec.addEventListener("click", (e) => {
      if (e.target.tagName === "BUTTON") {
        const s = e.target.closest(".sa");
        s.classList.toggle("open");
        e.target.textContent = s.classList.contains("open") ? "إخفاء الإجابة النموذجية" : "إظهار الإجابة النموذجية";
      }
    });
    main.appendChild(sec);
  }

  if (P.prev || P.next) {
    main.insertAdjacentHTML("beforeend",
      `<div class="pager">${P.prev ? `<a class="btn" href="${P.prev[0]}">→ ${P.prev[1]}</a>` : "<span></span>"}` +
      `${P.next ? `<a class="btn" href="${P.next[0]}">${P.next[1]} ←</a>` : ""}</div>`);
  }
})();
