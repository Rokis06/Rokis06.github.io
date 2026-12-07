// 11 LD: duomenų tikrinimas, pateikimas ir išvalymas.
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("cv-form");
  if (!form) return;

  const ids = ["vardas", "pavarde", "email", "telefonas", "adresas", "q1", "q2", "q3"];
  const fields = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  const sendButton = document.getElementById("siusti");
  const result = document.getElementById("form-result");
  const average = document.getElementById("form-average");
  const touched = new Set();

  function getError(id) {
    const value = fields[id].value.trim();
    if (!value) return "Privalomas laukas.";
    if (id === "vardas" || id === "pavarde") {
      return /^\p{L}+$/u.test(value) ? "" : "Naudokite tik raides.";
    }
    if (id === "email") {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? "" : "Neteisingas el. pašto formatas.";
    }
    if (id === "telefonas") {
      return /^\+370 6\d{2} \d{5}$/.test(value) ? "" : "Formatas: +370 6xx xxxxx.";
    }
    if (id === "q1" || id === "q2" || id === "q3") {
      const n = Number(value);
      return Number.isInteger(n) && n >= 1 && n <= 10 ? "" : "Įveskite sveiką skaičių nuo 1 iki 10.";
    }
    return ""; // Adresas turi būti netuščias.
  }

  function updateField(id) {
    const error = getError(id);
    const showError = touched.has(id) && !!error;
    fields[id].classList.toggle("is-invalid", showError);
    fields[id].setAttribute("aria-invalid", showError ? "true" : "false");
    document.getElementById("error-" + id).textContent = showError ? error : "";
    return !error;
  }

  function updateButton() {
    const allValid = ids.every(id => !getError(id));
    sendButton.disabled = !allValid;
  }

  function formatPhone(raw) {
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("370")) digits = digits.slice(3);
    else if (digits.startsWith("86") || digits.startsWith("06")) digits = digits.slice(1);
    digits = digits.slice(0, 8);
    if (!digits) return "";
    return "+370 " + digits.slice(0, 3) + (digits.length > 3 ? " " + digits.slice(3) : "");
  }

  ids.forEach(id => {
    fields[id].addEventListener("input", () => {
      if (id === "telefonas") fields[id].value = formatPhone(fields[id].value);
      touched.add(id);
      updateField(id);
      updateButton();
    });
    fields[id].addEventListener("blur", () => {
      touched.add(id);
      updateField(id);
      updateButton();
    });
  });

  form.addEventListener("submit", event => {
    event.preventDefault(); // Puslapio neperkrauname.
    ids.forEach(id => touched.add(id));
    ids.forEach(updateField);
    updateButton();
    if (sendButton.disabled) return;

    const data = {
      vardas: fields.vardas.value.trim(),
      pavarde: fields.pavarde.value.trim(),
      email: fields.email.value.trim(),
      telefonas: fields.telefonas.value.trim(),
      adresas: fields.adresas.value.trim(),
      q1: Number(fields.q1.value),
      q2: Number(fields.q2.value),
      q3: Number(fields.q3.value)
    };
    console.log("Formos duomenys:", data);

    const labels = {
      vardas: "Vardas", pavarde: "Pavardė", email: "El. paštas",
      telefonas: "Tel. numeris", adresas: "Adresas",
      q1: "Svetainės dizainas", q2: "Informacijos aiškumas",
      q3: "Bendras įvertinimas"
    };

    result.replaceChildren();
    const title = document.createElement("h4");
    title.textContent = "Įvesti duomenys";
    result.appendChild(title);
    const list = document.createElement("dl");
    list.className = "row ld11-results";
    ids.forEach(id => {
      const dt = document.createElement("dt");
      dt.className = "col-sm-5";
      dt.textContent = labels[id] + ":";
      const dd = document.createElement("dd");
      dd.className = "col-sm-7";
      dd.textContent = String(data[id]);
      list.append(dt, dd);
    });
    result.appendChild(list);

    const mean = (data.q1 + data.q2 + data.q3) / 3;
    average.textContent = `${data.vardas} ${data.pavarde}: ${mean.toFixed(2).replace(".", ",")}`;
  });

  form.addEventListener("reset", () => {
    // Po numatytojo HTML reset įvykdymo išvalome ir klaidų vaizdavimą.
    touched.clear();
    result.replaceChildren();
    average.textContent = "";
    ids.forEach(id => {
      fields[id].classList.remove("is-invalid");
      fields[id].removeAttribute("aria-invalid");
      document.getElementById("error-" + id).textContent = "";
    });
    sendButton.disabled = true;
  });

  updateButton();
});


// ================================================================
// 12 laboratorinis darbas: dinamines igudziu korteles, XP, lygis,
// rangas, progresas, statistika ir issaugojimas i localStorage.
// ================================================================
document.addEventListener("DOMContentLoaded", () => {
  const board = document.getElementById("ld12-board");
  if (!board) return;

  const pradiniaiIgudziai = [
    { id: "scada",       pavadinimas: "SCADA sistemų valdymas",           busena: "Planuojama", xp: 40 },
    { id: "kaupimas",    pavadinimas: "Energijos kaupimo sistemos",        busena: "Planuojama", xp: 40 },
    { id: "matlab",      pavadinimas: "MATLAB modeliavimas",               busena: "Mokomasi",   xp: 50 },
    { id: "kicad",       pavadinimas: "KiCad PCB projektavimas",           busena: "Mokomasi",   xp: 50 },
    { id: "tinklai",     pavadinimas: "Elektros tinklų modeliavimas",      busena: "Mokomasi",   xp: 50 },
    { id: "python",      pavadinimas: "Python programavimas",              busena: "Atlikta",    xp: 40 },
    { id: "grandines",   pavadinimas: "Elektros grandinių analizė",       busena: "Atlikta",    xp: 50 },
    { id: "autocad",     pavadinimas: "AutoCAD brėžiniai",                 busena: "Atlikta",    xp: 40 }
  ];
  const busenos = ["Planuojama", "Mokomasi", "Atlikta"];
  const storageKey = "rokas_cv_ld12_busenos_v1";
  // Tikrosios skilciu ribos: 0, 50, 150 ir 300 XP.
  const ribos = [
    { lygis: 1, nuo: 0, iki: 50, rangas: "Pradedantysis" },
    { lygis: 2, nuo: 50, iki: 150, rangas: "Praktikantas" },
    { lygis: 3, nuo: 150, iki: 300, rangas: "Specialistas" },
    { lygis: 4, nuo: 300, iki: null, rangas: "Profesionalas" }
  ];

  const $ = id => document.getElementById(id);
  const columns = {
    Planuojama: $("ld12-planuojama"),
    Mokomasi: $("ld12-mokomasi"),
    Atlikta: $("ld12-atlikta")
  };
  const igudziai = pradiniaiIgudziai.map(i => ({ ...i }));

  // 1. Papildoma dalis: atkuria tik zinomu igudziu teisingas busenas.
  function atkurtiBusenas() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;
      igudziai.forEach(item => {
        if (Object.hasOwn(saved, item.id) && busenos.includes(saved[item.id])) {
          item.busena = saved[item.id];
        }
      });
    } catch (error) {
      console.warn("Nepavyko nuskaityti išsaugotų įgūdžių būsenų.", error);
    }
  }

  // 2. Papildoma dalis: issaugo busenas pakeitus igudi.
  function issaugotiBusenas() {
    try {
      const busenuObjektas = Object.fromEntries(igudziai.map(i => [i.id, i.busena]));
      localStorage.setItem(storageKey, JSON.stringify(busenuObjektas));
      $("ld12-message").textContent = "Būsenos išsaugotos šioje naršyklėje.";
    } catch (error) {
      $("ld12-message").textContent = "Naršyklė neleidžia išsaugoti būsenų. Šiame puslapyje jos vis tiek veikia.";
    }
  }

  // 3. Kiekvienos korteles atvaizdavimas: HTML sugeneruojamas naudojant JS.
  function sukurtiKortele(item) {
    const card = document.createElement("div");
    card.className = "igudzio-kortele ld12-card";

    const title = document.createElement("h5");
    title.textContent = item.pavadinimas;

    const score = document.createElement("span");
    score.className = "ld12-xp-badge";
    score.textContent = item.xp + " XP";

    const label = document.createElement("label");
    label.className = "ld12-select-label";
    label.htmlFor = "ld12-skill-" + item.id;
    label.textContent = "Būsena:";

    const select = document.createElement("select");
    select.id = label.htmlFor;
    select.className = "ld12-state-select";
    select.setAttribute("aria-label", item.pavadinimas + " – būsena");
    busenos.forEach(busena => {
      const option = document.createElement("option");
      option.value = busena;
      option.textContent = busena;
      select.appendChild(option);
    });
    select.value = item.busena;

    select.addEventListener("change", () => {
      item.busena = select.value;
      issaugotiBusenas();
      atnaujintiModuli(); // Perkelia kortele ir perskaiciuoja viska be refresh.
    });

    card.append(title, score, label, select);
    return card;
  }

  // 4. Korteliu suskirstymas i tris kanban stulpelius.
  function parodytiKorteles() {
    busenos.forEach(busena => columns[busena].replaceChildren());
    igudziai.forEach(item => columns[item.busena].appendChild(sukurtiKortele(item)));
    $("ld12-count-planuojama").textContent = igudziai.filter(i => i.busena === "Planuojama").length;
    $("ld12-count-mokomasi").textContent = igudziai.filter(i => i.busena === "Mokomasi").length;
    $("ld12-count-atlikta").textContent = igudziai.filter(i => i.busena === "Atlikta").length;
  }

  // 5. Taškai skaičiuojami TIK už atliktus įgūdžius.
  function apskaiciuotiXP() {
    return igudziai.reduce((suma, item) => suma + (item.busena === "Atlikta" ? item.xp : 0), 0);
  }

  // 6. Lygio ir rango lentele pagal laboratorinio darbo salyga.
  function nustatytiLygi(xp) {
    return [...ribos].reverse().find(riba => xp >= riba.nuo);
  }

  // 7. XP, lygio, rango ir progreso juostos atnaujinimas.
  function atnaujintiPatirti() {
    const xp = apskaiciuotiXP();
    const current = nustatytiLygi(xp);
    const maxReached = current.lygis === 4;
    const procentai = maxReached
      ? 100
      : (xp - current.nuo) / (current.iki - current.nuo) * 100;
    const procentaiTekstas = Number(procentai.toFixed(1)).toLocaleString("lt-LT", { maximumFractionDigits: 1 });

    $("ld12-xp").textContent = xp + " XP";
    $("ld12-level").textContent = current.lygis + " lygis";
    $("ld12-rank").textContent = current.rangas;
    $("ld12-progress-fill").style.width = procentai + "%";

    const progress = $("ld12-progress");
    progress.setAttribute("aria-valuemin", String(current.nuo));
    progress.setAttribute("aria-valuemax", String(current.iki ?? xp));
    progress.setAttribute("aria-valuenow", String(xp));

    $("ld12-progress-text").textContent = maxReached
      ? `${xp} XP – 4 lygis, ${procentaiTekstas} % progreso`
      : `${xp} XP iš ${current.nuo}–${current.iki} XP intervalo – ${procentaiTekstas} %`;
    $("ld12-next-level").textContent = maxReached
      ? "Pasiektas aukščiausias – 4 lygis."
      : `Iki ${current.lygis + 1} lygio trūksta ${current.iki - xp} XP.`;
    $("ld12-available").textContent = igudziai.reduce((s, i) => s + i.xp, 0) + " XP";
  }

  // 8. Atliktu ir visu igudziu statistika.
  function atnaujintiStatistika() {
    const total = igudziai.length;
    const done = igudziai.filter(item => item.busena === "Atlikta").length;
    const procentai = total ? 100 * done / total : 0;
    $("ld12-total").textContent = total;
    $("ld12-done").textContent = done;
    $("ld12-done-percent").textContent = procentai.toLocaleString("lt-LT", {
      maximumFractionDigits: 1
    }) + " %";
  }

  // 9. Vienas kvietimas atnaujina visas tarpusavyje susijusias reiksmes.
  function atnaujintiModuli() {
    parodytiKorteles();
    atnaujintiPatirti();
    atnaujintiStatistika();
  }

  $("ld12-reset").addEventListener("click", () => {
    igudziai.forEach((item, index) => { item.busena = pradiniaiIgudziai[index].busena; });
    issaugotiBusenas();
    atnaujintiModuli();
    $("ld12-message").textContent = "Atkurtos pradinės būsenos ir išsaugoti pakeitimai.";
  });

  atkurtiBusenas();
  atnaujintiModuli();
  $("ld12-message").textContent = "Interaktyvus modulis veikia. Būsenos išsaugomos šioje naršyklėje.";
});
