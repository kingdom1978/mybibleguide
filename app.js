"use strict";

/* 나의 제자 만들기 플래너 — 개인용 정적 웹앱
   모든 데이터는 브라우저 localStorage에만 저장됩니다. */

const STORAGE_KEY = "mybibleguide:v1";

const STAGES = [
  { id: "prepare", name: "준비하기", icon: "🌱", short: "마음 밭 준비하기",
    desc: "친절과 연민, 우정으로 마음의 문을 엽니다.",
    ideas: ["먼저 다가가 대화를 트고, 상대의 말을 잘 들어 주며 공감하기",
            "집에 초대해 음식을 나누거나 함께할 활동 계획하기",
            "식사 준비 돕기, 아이 봐주기 등 실제 필요를 채워 봉사하기",
            "의미 있는 선물 전하기",
            "요리 교실이나 친교 행사 같은 교회 행사에 초대하기"] },
  { id: "plant", name: "심기", icon: "🌰", short: "진리의 씨 심기",
    desc: "인쇄물과 미디어를 전하고 신앙 모임에 초대합니다.",
    ideas: ["진리를 담은 출판물, 전도지, 책자 전하기 (전한 수량과 장소 기록하기)",
            "안식일학교, 예배, 기도 모임에 초대하기",
            "개인 간증이나 성경의 약속 나누기",
            "성경 공부를 소개하는 카드나 소책자를 인쇄물에 끼워 전하기",
            "전도 영상 링크를 메신저로 보내기"] },
  { id: "grow", name: "기르기", icon: "🌿", short: "영적인 관심 기르기",
    desc: "전체 맥락을 짚는 성경 연구로 관심을 키워 갑니다.",
    ideas: ["일대일 또는 소그룹으로 체계적인 성경 공부 진행하기",
            "직접 가르치기 어렵다면 다른 사람이 인도하는 성경 연구 모임이나 전도회에 연결하기",
            "매주 성경 연구 과목을 전달하고 함께 살펴보기",
            "질문에 답하며 진리를 삶과 연결해 주기"] },
  { id: "harvest", name: "추수하기", icon: "🌾", short: "결심 추수하기",
    desc: "성경 진리를 따르고 침례받도록 권유합니다.",
    ideas: ["침례공부를 통해 결심을 굳히도록 돕기",
            "구원, 안식일, 침례 등 주요 결심을 확인하고 기록하기",
            "결심을 미루는 이유를 들어 주고 기도로 함께하기",
            "침례일을 정하고 축하를 준비하기"] },
  { id: "preserve", name: "보존하기", icon: "🍎", short: "추수의 결실 보존하기",
    desc: "새 신자를 양육하고 공동체에 융화되도록 돕습니다.",
    ideas: ["제자훈련 공부를 일대일로 이어 가기",
            "안식일 식사 초대, 금요일 예배 초대 등으로 안식일을 특별하게 보내도록 돕기",
            "성경과 예언의 신 통독 계획 소개하기",
            "전도 키트를 보급하고 전도 활동에 파트너로 함께 가기",
            "안내, 성경 봉독 등 교회 봉사에 참여할 기회 맡기기",
            "영혼 구원 교육 프로그램에 등록하도록 돕기"] },
];
const stageById = (id) => STAGES.find((s) => s.id === id) || STAGES[0];

/* ---------- 상태 ---------- */
function emptyState() {
  return { version: 1, settings: { name: "", startDate: "" },
           people: [], activities: [], studies: [], nurture: [], journal: [] };
}
let state = load();
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    return Object.assign(emptyState(), parsed);
  } catch (e) { return emptyState(); }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => new Date().toISOString().slice(0, 10);

/* ---------- 유틸 ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function fmtDate(d) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${y}년 ${Number(m)}월 ${Number(day)}일`;
}
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
}
function emptyBox(icon, text) {
  return `<div class="empty card"><span class="big">${icon}</span>${esc(text)}</div>`;
}
function stageOptions(selected) {
  return STAGES.map((s) =>
    `<option value="${s.id}"${s.id === selected ? " selected" : ""}>${s.icon} ${s.name} — ${s.short}</option>`).join("");
}
function stageBadge(id) {
  const s = stageById(id);
  return `<span class="badge">${s.icon} ${s.name}</span>`;
}
function itemActions(kind, id) {
  return `<div class="item-actions">
    <button class="btn small" data-edit="${kind}" data-id="${id}">✏️ 수정</button>
    <button class="btn small danger" data-delete="${kind}" data-id="${id}">삭제</button>
  </div>`;
}

/* ---------- 탭 ---------- */
function showTab(name) {
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  $$(".panel").forEach((p) => p.classList.toggle("active", p.id === "panel-" + name));
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderAll();
}
$("#tabs").addEventListener("click", (e) => {
  const tab = e.target.closest(".tab");
  if (tab) showTab(tab.dataset.tab);
});
document.addEventListener("click", (e) => {
  const goto = e.target.closest("[data-goto]");
  if (goto) {
    showTab(goto.dataset.goto);
    if (goto.dataset.openForm) openForm(goto.dataset.openForm);
  }
  const toggle = e.target.closest("[data-toggle-form]");
  if (toggle) toggleForm(toggle.dataset.toggleForm);
  const cancel = e.target.closest("[data-cancel-form]");
  if (cancel) closeForm(cancel.dataset.cancelForm);
});

/* 폼 열기/닫기: wrap id = form id + "Wrap" */
function formOf(wrapId) { return document.getElementById(wrapId.replace(/Wrap$/, "")); }
function openForm(wrapId) {
  const form = formOf(wrapId);
  form.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  const first = form.querySelector("input:not([type=hidden]),textarea,select");
  if (first) first.focus({ preventScroll: true });
}
function closeForm(wrapId) {
  const form = formOf(wrapId);
  form.reset();
  form.querySelector("input[type=hidden]").value = "";
  form.classList.add("hidden");
  setDefaultDates();
}
function toggleForm(wrapId) {
  const form = formOf(wrapId);
  if (form.classList.contains("hidden")) { form.reset(); form.querySelector("input[type=hidden]").value = ""; setDefaultDates(); openForm(wrapId); }
  else closeForm(wrapId);
}
function setDefaultDates() {
  ["personCreated", "activityDate", "journalDate", "nurtureDate"].forEach((id) => {
    const el = document.getElementById(id);
    if (el && !el.value) el.value = today();
  });
}

/* ---------- 홈 ---------- */
function renderHome() {
  const name = state.settings.name.trim();
  $("#welcomeTitle").textContent = name ? `${name}님, 오늘도 한 사람을 향해 🌱` : "오늘도 한 사람을 향해 🌱";
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 6);
  const weekCount = state.activities.filter((a) => a.date && new Date(a.date) >= weekAgo).length;
  const baptized = state.studies.filter((s) => s.baptism).length;
  $("#statGrid").innerHTML = [
    [state.people.length, "🙏 기도하는 관심자"],
    [weekCount, "🤝 최근 7일 활동"],
    [state.studies.length, "📚 학습 기록"],
    [baptized, "💧 침례 기록"],
    [state.journal.length, "✍️ 간증·성찰"],
  ].map(([n, label]) => `<div class="stat"><div class="num">${n}</div><div class="label">${label}</div></div>`).join("");

  $("#stageFlow").innerHTML = STAGES.map((s) => {
    const count = state.people.filter((p) => p.stage === s.id).length;
    return `<button class="stage-chip" data-stage-jump="${s.id}">
      <span class="icon">${s.icon}</span><span class="name">${s.name}</span>
      <span class="desc">${esc(s.desc)}</span><span class="count">${count}명</span></button>`;
  }).join("");

  const recent = [...state.activities].sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 5);
  $("#recentActivities").innerHTML = recent.length
    ? recent.map((a) => `<div class="mini-item">
        <div>${stageBadge(a.stage)} <strong>${esc(a.person || "")}</strong></div>
        <div>${esc(a.content)}</div>
        <div class="meta">${fmtDate(a.date)}</div></div>`).join("")
    : `<div class="empty"><span class="big">🤝</span>아직 활동 기록이 없어요.<br>작은 친절 하나부터 기록해 보세요.</div>`;

  const prayer = state.people.slice(0, 7);
  $("#prayerList").innerHTML = prayer.length
    ? prayer.map((p) => `<div class="mini-item">
        <div><strong>${esc(p.name)}</strong> ${stageBadge(p.stage)}</div>
        ${p.prayer ? `<div class="meta">🙏 ${esc(p.prayer)}</div>` : ""}</div>`).join("")
    : `<div class="empty"><span class="big">🙏</span>관심자 목록에 기도할 이름을 적어 보세요.</div>`;
}
document.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-stage-jump]");
  if (chip) {
    showTab("people");
    $("#peopleStageFilter").value = chip.dataset.stageJump;
    renderPeople();
  }
});

/* ---------- 읽고 배우기 ---------- */
function renderGuide() {
  $("#guideStages").innerHTML = STAGES.map((s, i) => `
    <div class="guide-stage">
      <h4>${s.icon} ${i + 1}. ${s.short} <span class="muted">(${s.name})</span></h4>
      <div>${esc(s.desc)}</div>
      <ul>${s.ideas.map((idea) => `<li>${esc(idea)}</li>`).join("")}</ul>
    </div>`).join("");
}

/* ---------- 관심자 ---------- */
function renderPeople() {
  const q = $("#peopleSearch").value.trim().toLowerCase();
  const stage = $("#peopleStageFilter").value;
  const rel = $("#peopleRelationFilter").value;
  const list = state.people.filter((p) =>
    (!stage || p.stage === stage) && (!rel || p.relation === rel) &&
    (!q || [p.name, p.prayer, p.memo].join(" ").toLowerCase().includes(q)));
  $("#peopleList").innerHTML = list.length ? list.map((p) => `
    <article class="item">
      <div class="item-head">
        <span class="item-title">${esc(p.name)}</span>
        <span class="badges"><span class="badge warm">${esc(p.relation)}</span>${stageBadge(p.stage)}</span>
      </div>
      <div class="meta">등록일 ${fmtDate(p.created) || "-"}</div>
      ${p.prayer ? `<div class="field"><b>🙏 기도</b> ${esc(p.prayer)}</div>` : ""}
      ${p.memo ? `<div class="body">${esc(p.memo)}</div>` : ""}
      <div class="item-actions">
        <label class="meta">단계 이동
          <select class="stage-select-inline" data-stage-change="${p.id}">${stageOptions(p.stage)}</select>
        </label>
        <button class="btn small" data-edit="people" data-id="${p.id}">✏️ 수정</button>
        <button class="btn small" data-log-activity="${esc(p.name)}">＋ 활동 기록</button>
        <button class="btn small danger" data-delete="people" data-id="${p.id}">삭제</button>
      </div>
    </article>`).join("")
    : emptyBox("🙏", "아직 관심자가 없어요. 기도할 한 사람의 이름부터 적어 보세요.");
  $("#peopleDatalist").innerHTML = state.people.map((p) => `<option value="${esc(p.name)}">`).join("");
}
$("#personForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("#personId").value;
  const data = {
    name: $("#personName").value.trim(), relation: $("#personRelation").value,
    stage: $("#personStage").value, created: $("#personCreated").value || today(),
    prayer: $("#personPrayer").value.trim(), memo: $("#personMemo").value.trim(),
  };
  if (!data.name) return;
  if (id) Object.assign(state.people.find((p) => p.id === id), data);
  else state.people.push({ id: uid(), ...data });
  save(); closeForm("personFormWrap"); renderAll(); toast("관심자를 저장했어요 🙏");
});
["peopleSearch", "peopleStageFilter", "peopleRelationFilter"].forEach((id) =>
  document.getElementById(id).addEventListener("input", renderPeople));
document.addEventListener("change", (e) => {
  const sel = e.target.closest("[data-stage-change]");
  if (sel) {
    const person = state.people.find((p) => p.id === sel.dataset.stageChange);
    if (person) { person.stage = sel.value; save(); renderAll(); toast(`${person.name}님을 '${stageById(sel.value).name}' 단계로 옮겼어요`); }
  }
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-log-activity]");
  if (btn) {
    showTab("activities");
    openForm("activityFormWrap");
    $("#activityPerson").value = btn.dataset.logActivity;
    const person = state.people.find((p) => p.name === btn.dataset.logActivity);
    if (person) $("#activityStage").value = person.stage;
  }
});

/* ---------- 활동 기록 ---------- */
function renderActivities() {
  const q = $("#activitySearch").value.trim().toLowerCase();
  const stage = $("#activityStageFilter").value;
  const list = [...state.activities]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .filter((a) => (!stage || a.stage === stage) &&
      (!q || [a.person, a.content].join(" ").toLowerCase().includes(q)));
  $("#activityList").innerHTML = list.length ? list.map((a) => `
    <article class="item">
      <div class="item-head">
        <span class="item-title">${esc(a.person || "활동")}</span>
        <span class="badges">${stageBadge(a.stage)}<span class="badge gray">${fmtDate(a.date)}</span></span>
      </div>
      <div class="body">${esc(a.content)}</div>
      ${itemActions("activities", a.id)}
    </article>`).join("")
    : emptyBox("🤝", "아직 활동 기록이 없어요. 오늘의 작은 만남을 기록해 보세요.");
}
$("#activityForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("#activityId").value;
  const data = {
    date: $("#activityDate").value || today(), stage: $("#activityStage").value,
    person: $("#activityPerson").value.trim(), content: $("#activityContent").value.trim(),
  };
  if (!data.content) return;
  if (id) Object.assign(state.activities.find((a) => a.id === id), data);
  else state.activities.push({ id: uid(), ...data });
  save(); closeForm("activityFormWrap"); renderAll(); toast("활동을 기록했어요 🤝");
});
["activitySearch", "activityStageFilter"].forEach((id) =>
  document.getElementById(id).addEventListener("input", renderActivities));

/* ---------- 학습 기록 ---------- */
function renderStudies() {
  const q = $("#studySearch").value.trim().toLowerCase();
  const type = $("#studyTypeFilter").value;
  const list = [...state.studies]
    .sort((a, b) => (b.start || "").localeCompare(a.start || ""))
    .filter((s) => (!type || s.type === type) &&
      (!q || [s.person, s.course, s.decisions].join(" ").toLowerCase().includes(q)));
  $("#studyList").innerHTML = list.length ? list.map((s) => `
    <article class="item">
      <div class="item-head">
        <span class="item-title">${esc(s.person)}</span>
        <span class="badges"><span class="badge warm">${esc(s.type)}</span>
        ${s.baptism ? `<span class="badge">💧 침례 ${fmtDate(s.baptism)}</span>` : ""}</span>
      </div>
      <div class="meta">${esc(s.course || "")}${s.course ? " · " : ""}${esc(s.format)}
        ${s.start ? ` · ${fmtDate(s.start)}` : ""}${s.end ? ` ~ ${fmtDate(s.end)}` : ""}</div>
      ${s.decisions ? `<div class="field"><b>주요 결심</b> ${esc(s.decisions)}</div>` : ""}
      ${s.memo ? `<div class="body">${esc(s.memo)}</div>` : ""}
      ${itemActions("studies", s.id)}
    </article>`).join("")
    : emptyBox("📚", "아직 학습 기록이 없어요. 성경 공부를 시작하면 여기에 기록하세요.");
}
$("#studyForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("#studyId").value;
  const data = {
    person: $("#studyPerson").value.trim(), type: $("#studyType").value,
    course: $("#studyCourse").value.trim(), format: $("#studyFormat").value,
    start: $("#studyStart").value, end: $("#studyEnd").value,
    baptism: $("#studyBaptism").value, decisions: $("#studyDecisions").value.trim(),
    memo: $("#studyMemo").value.trim(),
  };
  if (!data.person) return;
  if (id) Object.assign(state.studies.find((s) => s.id === id), data);
  else state.studies.push({ id: uid(), ...data });
  save(); closeForm("studyFormWrap"); renderAll(); toast("학습 기록을 저장했어요 📚");
});
["studySearch", "studyTypeFilter"].forEach((id) =>
  document.getElementById(id).addEventListener("input", renderStudies));

/* ---------- 양육 기록 ---------- */
function syncNurtureFields() {
  const isStudy = $("#nurtureType").value === "study";
  $("#nurtureStudyFields").classList.toggle("hidden", !isStudy);
  $("#nurtureActivityFields").classList.toggle("hidden", isStudy);
}
$("#nurtureType").addEventListener("change", syncNurtureFields);
function renderNurture() {
  const q = $("#nurtureSearch").value.trim().toLowerCase();
  const type = $("#nurtureTypeFilter").value;
  const key = (n) => n.type === "activity" ? (n.date || "") : (n.start || "");
  const list = [...state.nurture]
    .sort((a, b) => key(b).localeCompare(key(a)))
    .filter((n) => (!type || n.type === type) &&
      (!q || [n.person, n.course, n.content, n.memo].join(" ").toLowerCase().includes(q)));
  $("#nurtureList").innerHTML = list.length ? list.map((n) => `
    <article class="item">
      <div class="item-head">
        <span class="item-title">${esc(n.person)}</span>
        <span class="badges"><span class="badge">${n.type === "study" ? "🌿 제자훈련 공부" : "🍎 양육 활동"}</span></span>
      </div>
      ${n.type === "study"
        ? `<div class="meta">${esc(n.course || "")}${n.course ? " · " : ""}${esc(n.format || "")}
             ${n.start ? ` · ${fmtDate(n.start)}` : ""}${n.end ? ` ~ ${fmtDate(n.end)}` : ""}</div>`
        : `<div class="meta">${fmtDate(n.date)}</div><div class="body">${esc(n.content || "")}</div>`}
      ${n.memo ? `<div class="body">${esc(n.memo)}</div>` : ""}
      ${itemActions("nurture", n.id)}
    </article>`).join("")
    : emptyBox("🌿", "아직 양육 기록이 없어요. 새 신자를 돌보는 일을 기록해 보세요.");
}
$("#nurtureForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("#nurtureId").value;
  const data = {
    person: $("#nurturePerson").value.trim(), type: $("#nurtureType").value,
    course: $("#nurtureCourse").value.trim(), format: $("#nurtureFormat").value,
    start: $("#nurtureStart").value, end: $("#nurtureEnd").value,
    date: $("#nurtureDate").value, content: $("#nurtureContent").value.trim(),
    memo: $("#nurtureMemo").value.trim(),
  };
  if (!data.person) return;
  if (id) Object.assign(state.nurture.find((n) => n.id === id), data);
  else state.nurture.push({ id: uid(), ...data });
  save(); closeForm("nurtureFormWrap"); syncNurtureFields(); renderAll(); toast("양육 기록을 저장했어요 🌿");
});
["nurtureSearch", "nurtureTypeFilter"].forEach((id) =>
  document.getElementById(id).addEventListener("input", renderNurture));

/* ---------- 간증과 성찰 ---------- */
function renderJournal() {
  const q = $("#journalSearch").value.trim().toLowerCase();
  const list = [...state.journal]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .filter((j) => !q || [j.title, j.content].join(" ").toLowerCase().includes(q));
  $("#journalList").innerHTML = list.length ? list.map((j) => `
    <article class="item">
      <div class="item-head">
        <span class="item-title">${esc(j.title || "간증과 성찰")}</span>
        <span class="badges"><span class="badge gray">${fmtDate(j.date)}</span></span>
      </div>
      <div class="body">${esc(j.content)}</div>
      ${itemActions("journal", j.id)}
    </article>`).join("")
    : emptyBox("✍️", "아직 기록이 없어요. 오늘의 경험과 감사를 적어 보세요.");
}
$("#journalForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("#journalId").value;
  const data = {
    date: $("#journalDate").value || today(), title: $("#journalTitle").value.trim(),
    content: $("#journalContent").value.trim(),
  };
  if (!data.content) return;
  if (id) Object.assign(state.journal.find((j) => j.id === id), data);
  else state.journal.push({ id: uid(), ...data });
  save(); closeForm("journalFormWrap"); renderAll(); toast("간증과 성찰을 저장했어요 ✍️");
});
$("#journalSearch").addEventListener("input", renderJournal);

/* ---------- 수정/삭제 공통 ---------- */
const EDITORS = {
  people(p) {
    openForm("personFormWrap");
    $("#personId").value = p.id; $("#personName").value = p.name;
    $("#personRelation").value = p.relation; $("#personStage").value = p.stage;
    $("#personCreated").value = p.created || ""; $("#personPrayer").value = p.prayer || "";
    $("#personMemo").value = p.memo || "";
  },
  activities(a) {
    openForm("activityFormWrap");
    $("#activityId").value = a.id; $("#activityDate").value = a.date || "";
    $("#activityStage").value = a.stage; $("#activityPerson").value = a.person || "";
    $("#activityContent").value = a.content || "";
  },
  studies(s) {
    openForm("studyFormWrap");
    $("#studyId").value = s.id; $("#studyPerson").value = s.person;
    $("#studyType").value = s.type; $("#studyCourse").value = s.course || "";
    $("#studyFormat").value = s.format; $("#studyStart").value = s.start || "";
    $("#studyEnd").value = s.end || ""; $("#studyBaptism").value = s.baptism || "";
    $("#studyDecisions").value = s.decisions || ""; $("#studyMemo").value = s.memo || "";
  },
  nurture(n) {
    openForm("nurtureFormWrap");
    $("#nurtureId").value = n.id; $("#nurturePerson").value = n.person;
    $("#nurtureType").value = n.type; syncNurtureFields();
    $("#nurtureCourse").value = n.course || ""; $("#nurtureFormat").value = n.format || "일대일";
    $("#nurtureStart").value = n.start || ""; $("#nurtureEnd").value = n.end || "";
    $("#nurtureDate").value = n.date || ""; $("#nurtureContent").value = n.content || "";
    $("#nurtureMemo").value = n.memo || "";
  },
  journal(j) {
    openForm("journalFormWrap");
    $("#journalId").value = j.id; $("#journalDate").value = j.date || "";
    $("#journalTitle").value = j.title || ""; $("#journalContent").value = j.content || "";
  },
};
document.addEventListener("click", (e) => {
  const editBtn = e.target.closest("[data-edit]");
  if (editBtn) {
    const item = state[editBtn.dataset.edit].find((x) => x.id === editBtn.dataset.id);
    if (item) EDITORS[editBtn.dataset.edit](item);
    return;
  }
  const delBtn = e.target.closest("[data-delete]");
  if (delBtn) {
    if (!confirm("이 기록을 삭제할까요? 되돌릴 수 없습니다.")) return;
    state[delBtn.dataset.delete] = state[delBtn.dataset.delete].filter((x) => x.id !== delBtn.dataset.id);
    save(); renderAll(); toast("삭제했어요");
  }
});

/* ---------- 설정·백업 ---------- */
function renderSettings() {
  $("#settingName").value = state.settings.name || "";
  $("#settingStart").value = state.settings.startDate || "";
  $("#dataSummary").textContent =
    `현재 기록: 관심자 ${state.people.length}명 · 활동 ${state.activities.length}건 · ` +
    `학습 ${state.studies.length}건 · 양육 ${state.nurture.length}건 · 간증·성찰 ${state.journal.length}건`;
  const name = state.settings.name.trim();
  $("#headerSubtitle").textContent = name
    ? `${name}님의 바이블가이드 개인 플래너 · 글로벌 TMI`
    : "바이블가이드 개인 플래너 · 글로벌 TMI";
}
$("#settingsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  state.settings.name = $("#settingName").value.trim();
  state.settings.startDate = $("#settingStart").value;
  save(); renderAll(); toast("설정을 저장했어요 ⚙️");
});
$("#exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `mybibleguide-backup-${today()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast("백업 파일을 내려받았어요 ⬇️");
});
$("#importFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.people)) throw new Error("형식 오류");
      if (!confirm("백업 파일로 현재 데이터를 교체할까요? 현재 기록은 덮어써집니다.")) return;
      state = Object.assign(emptyState(), parsed);
      save(); renderAll(); toast("백업을 가져왔어요 ⬆️");
    } catch (err) { alert("백업 파일을 읽을 수 없어요. mybibleguide에서 내보낸 JSON 파일인지 확인해 주세요."); }
    e.target.value = "";
  };
  reader.readAsText(file);
});
$("#seedBtn").addEventListener("click", () => {
  if (!confirm("예시 데이터를 추가할까요? 나중에 각각 삭제할 수 있어요.")) return;
  const t = today();
  state.people.push(
    { id: uid(), name: "(예시) 이웃 김OO", relation: "이웃", stage: "prepare", created: t,
      prayer: "마음이 열리고 우정이 깊어지도록", memo: "예시 데이터입니다. 수정하거나 삭제하세요." },
    { id: uid(), name: "(예시) 동료 박OO", relation: "동료", stage: "grow", created: t,
      prayer: "성경 공부를 통해 진리를 깨닫도록", memo: "" });
  state.activities.push(
    { id: uid(), date: t, stage: "prepare", person: "(예시) 이웃 김OO", content: "(예시) 저녁식사에 초대해 함께 식사함" },
    { id: uid(), date: t, stage: "plant", person: "(예시) 동료 박OO", content: "(예시) 성경 공부 초대 카드를 전함" });
  state.journal.push({ id: uid(), date: t, title: "(예시) 첫 기록",
    content: "예시 데이터입니다. 오늘의 만남과 감사를 여기에 기록해 보세요." });
  save(); renderAll(); toast("예시 데이터를 넣었어요 🌱");
});
$("#clearBtn").addEventListener("click", () => {
  if (!confirm("정말 모든 기록을 삭제할까요? 이 작업은 되돌릴 수 없습니다.")) return;
  if (!confirm("백업 파일을 먼저 내려받아 두셨나요? 삭제하려면 확인을 눌러 주세요.")) return;
  state = emptyState();
  save(); renderAll(); toast("전체 데이터를 삭제했어요");
});

/* ---------- 초기화 ---------- */
function renderAll() {
  renderHome(); renderPeople(); renderActivities();
  renderStudies(); renderNurture(); renderJournal(); renderSettings();
}
function init() {
  $("#personStage").innerHTML = stageOptions("prepare");
  $("#activityStage").innerHTML = stageOptions("prepare");
  const filterOpts = STAGES.map((s) => `<option value="${s.id}">${s.icon} ${s.name}</option>`).join("");
  $("#peopleStageFilter").innerHTML = `<option value="">모든 단계</option>` + filterOpts;
  $("#activityStageFilter").innerHTML = `<option value="">모든 단계</option>` + filterOpts;
  renderGuide();
  setDefaultDates();
  syncNurtureFields();
  renderAll();
}
init();
