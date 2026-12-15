const PUBLIC_INVESTMENT_APPRAISAL_TEMPLATE_VERSION = 1;
const PUBLIC_INVESTMENT_APPRAISAL_STATUS_VALUES = ["draft", "reviewing", "supplement", "pending-approval", "completed", "rejected"];
const PUBLIC_INVESTMENT_APPRAISAL_CHECK_VALUES = ["pending", "pass", "supplement", "fail", "na"];
const PUBLIC_INVESTMENT_APPRAISAL_CHECKLIST = Object.freeze([
  { id: "legal", group: "Pháp lý và thẩm quyền", title: "Hồ sơ pháp lý, thẩm quyền quyết định và trình tự lập dự án", basis: "Kiểm tra tính đầy đủ, hợp lệ và đúng thẩm quyền." },
  { id: "planning", group: "Pháp lý và thẩm quyền", title: "Sự phù hợp với quy hoạch, kế hoạch và chương trình đầu tư công", basis: "Đối chiếu quy hoạch và danh mục kế hoạch vốn có liên quan." },
  { id: "necessity", group: "Sự cần thiết và mục tiêu", title: "Sự cần thiết đầu tư, mục tiêu và đối tượng thụ hưởng", basis: "Làm rõ vấn đề cần giải quyết và kết quả đầu ra." },
  { id: "scale", group: "Sự cần thiết và mục tiêu", title: "Quy mô, địa điểm và phương án đầu tư", basis: "Đánh giá sự phù hợp giữa mục tiêu, quy mô và nhu cầu sử dụng." },
  { id: "land", group: "Đất đai, GPMB và môi trường", title: "Nhu cầu sử dụng đất, hiện trạng và phương án GPMB", basis: "Đối chiếu hồ sơ đất đai, GPMB và khả năng bàn giao mặt bằng." },
  { id: "environment", group: "Đất đai, GPMB và môi trường", title: "Môi trường, phòng cháy chữa cháy và yêu cầu chuyên ngành", basis: "Xác định thủ tục, giấy phép và rủi ro chuyên ngành cần hoàn thành." },
  { id: "technical", group: "Giải pháp và tiến độ", title: "Giải pháp kỹ thuật, công nghệ, thiết kế và tiêu chuẩn áp dụng", basis: "Đánh giá phương án kỹ thuật và cấu phần xây dựng nếu có." },
  { id: "schedule", group: "Giải pháp và tiến độ", title: "Tiến độ, phân kỳ đầu tư và khả năng tổ chức thực hiện", basis: "Kiểm tra tính khả thi của mốc triển khai và nguồn lực." },
  { id: "cost", group: "Tổng mức đầu tư và nguồn vốn", title: "Tổng mức đầu tư, cơ cấu chi phí và cơ sở xác định", basis: "Đối chiếu khối lượng, suất vốn, định mức và dự phòng." },
  { id: "capital", group: "Tổng mức đầu tư và nguồn vốn", title: "Nguồn vốn, khả năng cân đối và kế hoạch bố trí vốn", basis: "Đánh giá tính chắc chắn của nguồn vốn và tiến độ giải ngân." },
  { id: "effectiveness", group: "Hiệu quả và rủi ro", title: "Hiệu quả kinh tế - xã hội và chỉ tiêu đánh giá", basis: "Làm rõ lợi ích, tác động và khả năng đạt mục tiêu." },
  { id: "risk", group: "Hiệu quả và rủi ro", title: "Rủi ro, điều kiện thực hiện và kiến nghị kiểm soát", basis: "Nhận diện rủi ro chính, trách nhiệm và biện pháp xử lý." },
]);

function publicInvestmentAppraisalText(value, maxLength = 240, multiline = false) {
  const source = String(value || "").trim();
  const normalized = multiline
    ? source.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n")
    : source.replace(/\s+/g, " ");
  return normalized.slice(0, maxLength);
}

function publicInvestmentAppraisalIds(value, limit = 100) {
  return [...new Set((Array.isArray(value) ? value : []).map((item) => String(item || "").trim()).filter(Boolean))].slice(0, limit);
}

function normalizePublicInvestmentAppraisalChecklist(value = []) {
  const saved = new Map((Array.isArray(value) ? value : [])
    .filter((item) => item && typeof item === "object")
    .map((item) => [String(item.id || ""), item]));
  return PUBLIC_INVESTMENT_APPRAISAL_CHECKLIST.map((template) => {
    const item = saved.get(template.id) || {};
    const status = PUBLIC_INVESTMENT_APPRAISAL_CHECK_VALUES.includes(String(item.status || "")) ? String(item.status) : "pending";
    return {
      id: template.id,
      status,
      note: publicInvestmentAppraisalText(item.note, 3000, true),
    };
  });
}

function normalizePublicInvestmentAppraisalOpinions(value = []) {
  return (Array.isArray(value) ? value : [])
    .filter((item) => item && typeof item === "object")
    .map((item, index) => ({
      id: String(item.id || `appraisal-opinion-${index}`),
      unit: publicInvestmentAppraisalText(item.unit, 160),
      personId: String(item.personId || ""),
      dueDate: gpmbIsoDate(item.dueDate),
      status: ["pending", "received"].includes(String(item.status || "")) ? String(item.status) : "pending",
      response: publicInvestmentAppraisalText(item.response, 4000, true),
      requestedAt: String(item.requestedAt || ""),
      respondedAt: String(item.respondedAt || ""),
    }))
    .filter((item) => item.unit || item.personId)
    .slice(-50);
}

function normalizePublicInvestmentAppraisalHistory(value = []) {
  return (Array.isArray(value) ? value : [])
    .filter((item) => item && typeof item === "object")
    .map((item, index) => ({
      id: String(item.id || `appraisal-history-${index}`),
      action: publicInvestmentAppraisalText(item.action, 180),
      details: publicInvestmentAppraisalText(item.details, 1000, true),
      createdAt: String(item.createdAt || ""),
      createdBy: publicInvestmentAppraisalText(item.createdBy, 160),
      createdById: String(item.createdById || ""),
    }))
    .filter((item) => item.action || item.createdAt)
    .slice(-200);
}

function normalizePublicInvestmentAppraisals(appraisals = [], projects = []) {
  const projectByIdentifier = new Map((Array.isArray(projects) ? projects : []).map((project) => [String(project.id || ""), project]));
  const usedCodes = new Set();
  return (Array.isArray(appraisals) ? appraisals : [])
    .filter((item) => item && typeof item === "object" && String(item.id || "").trim())
    .map((item) => {
      const project = projectByIdentifier.get(String(item.projectId || ""));
      if (!project) return null;
      const rawCode = publicInvestmentAppraisalText(item.code, 80).toUpperCase();
      const codeKey = rawCode.toLocaleLowerCase("vi");
      if (!rawCode || usedCodes.has(codeKey)) return null;
      usedCodes.add(codeKey);
      return {
        ...item,
        projectId: project.id,
        projectName: String(project.name || ""),
        code: rawCode,
        title: publicInvestmentAppraisalText(item.title, 240),
        stage: ["investment-policy", "investment-decision", "adjustment"].includes(String(item.stage || "")) ? String(item.stage) : "investment-decision",
        projectGroup: ["A", "B", "C", "other"].includes(String(item.projectGroup || "")) ? String(item.projectGroup) : "C",
        sector: publicInvestmentAppraisalText(item.sector, 160),
        authority: publicInvestmentAppraisalText(item.authority, 180),
        capitalSource: publicInvestmentAppraisalText(item.capitalSource, 220),
        hasConstructionComponent: item.hasConstructionComponent === true,
        receivedDate: gpmbIsoDate(item.receivedDate),
        dueDate: gpmbIsoDate(item.dueDate),
        status: PUBLIC_INVESTMENT_APPRAISAL_STATUS_VALUES.includes(String(item.status || "")) ? String(item.status) : "draft",
        departmentId: String(item.departmentId || ""),
        leadAppraiserId: String(item.leadAppraiserId || ""),
        assigneeIds: publicInvestmentAppraisalIds(item.assigneeIds).filter((id) => id !== String(item.leadAppraiserId || "")),
        taskId: String(item.taskId || ""),
        archiveRecordIds: publicInvestmentAppraisalIds(item.archiveRecordIds),
        templateVersion: PUBLIC_INVESTMENT_APPRAISAL_TEMPLATE_VERSION,
        checklist: normalizePublicInvestmentAppraisalChecklist(item.checklist),
        opinions: normalizePublicInvestmentAppraisalOpinions(item.opinions),
        conclusion: publicInvestmentAppraisalText(item.conclusion, 12000, true),
        history: normalizePublicInvestmentAppraisalHistory(item.history),
      };
    })
    .filter(Boolean);
}


let publicInvestmentAppraisalOpinionDrafts = [];

function publicInvestmentAppraisalOnlineSyncSupported() {
  if (isOfflineFileRuntime() || ["localhost", "127.0.0.1"].includes(window.location.hostname)) return true;
  return usingSupabaseSync() && deploymentVersionAtLeast(sharedSync.deploymentVersion, PUBLIC_INVESTMENT_APPRAISAL_DEPLOYMENT_VERSION);
}

function publicInvestmentAppraisalPersonId(account = currentAccount()) {
  return String(account?.personId || currentPerson()?.id || "");
}

function canCreatePublicInvestmentAppraisal(account = currentAccount()) {
  if (!account || !moduleIsAvailableToAccount(PUBLIC_INVESTMENT_HUB_VIEW, account)) return false;
  return account.role === "admin" || publicInvestmentIsAppraiser(account);
}

function canViewPublicInvestmentAppraisal(record, account = currentAccount()) {
  if (!account || !record || !moduleIsAvailableToAccount(PUBLIC_INVESTMENT_HUB_VIEW, account)) return false;
  if (publicInvestmentCanViewAll(account)) return true;
  const personId = publicInvestmentAppraisalPersonId(account);
  const assigned = String(record.leadAppraiserId || "") === personId || (record.assigneeIds || []).includes(personId);
  if (assigned) return true;
  const project = (state.publicInvestmentProjects || []).find((item) => String(item.projectId || "") === String(record.projectId || ""));
  return Boolean(project && [String(project.managerId || ""), ...(project.participantIds || [])].includes(personId));
}

function canEditPublicInvestmentAppraisal(record, account = currentAccount()) {
  if (!canViewPublicInvestmentAppraisal(record, account)) return false;
  return account.role === "admin" || (publicInvestmentIsAppraiser(account) && record.status !== "completed");
}

function canConcludePublicInvestmentAppraisal(record, account = currentAccount()) {
  if (!account || !record) return false;
  const role = roleById(personById(account.personId)?.roleId);
  return publicInvestmentIsAppraiser(account)
    && account.role === "section_head"
    && publicInvestmentIdentity(role?.name || "").includes("truongbophanthamdinh")
    && String(record.departmentId || "") === String(personById(account.personId)?.departmentId || "");
}

function canDeletePublicInvestmentAppraisal(record) {
  return Boolean(record && isAdmin());
}

function publicInvestmentAppraisalById(id) {
  return (state.publicInvestmentAppraisals || []).find((item) => item.id === String(id || "")) || null;
}

function publicInvestmentAppraisalStatusLabel(status) {
  return {
    draft: "Đang chuẩn bị",
    reviewing: "Đang thẩm định",
    supplement: "Chờ bổ sung",
    "pending-approval": "Chờ phê duyệt",
    completed: "Đã phê duyệt",
    rejected: "Không đạt",
  }[status] || "Đang chuẩn bị";
}

function publicInvestmentAppraisalStageLabel(stage) {
  return {
    "investment-policy": "Chủ trương đầu tư",
    "investment-decision": "Quyết định đầu tư",
    adjustment: "Điều chỉnh dự án",
  }[stage] || "Quyết định đầu tư";
}

function publicInvestmentAppraisalCheckLabel(status) {
  return {
    pending: "Chưa đánh giá",
    pass: "Đạt",
    supplement: "Cần bổ sung",
    fail: "Không đạt",
    na: "Không áp dụng",
  }[status] || "Chưa đánh giá";
}

function publicInvestmentAppraisalProgress(record) {
  const checklist = normalizePublicInvestmentAppraisalChecklist(record?.checklist);
  const applicable = checklist.filter((item) => item.status !== "na");
  const reviewed = applicable.filter((item) => item.status !== "pending").length;
  return applicable.length ? Math.round(reviewed / applicable.length * 100) : 100;
}

function visiblePublicInvestmentAppraisals() {
  return (state.publicInvestmentAppraisals || []).filter((record) => canViewPublicInvestmentAppraisal(record));
}

function renderPublicInvestmentAppraisalMetrics(records = visiblePublicInvestmentAppraisals()) {
  const today = gpmbWorkflowTodayIso();
  const counts = {
    total: records.length,
    reviewing: records.filter((item) => ["draft", "reviewing", "pending-approval"].includes(item.status)).length,
    supplement: records.filter((item) => item.status === "supplement").length,
    overdue: records.filter((item) => item.dueDate && item.dueDate < today && !["completed", "rejected"].includes(item.status)).length,
  };
  const container = byId("publicInvestmentAppraisalMetrics");
  if (!container) return;
  container.innerHTML = [
    ["Tổng hồ sơ", counts.total, "Trong phạm vi tài khoản"],
    ["Đang xử lý", counts.reviewing, "Bao gồm hồ sơ chờ phê duyệt"],
    ["Chờ bổ sung", counts.supplement, "Cần hoàn thiện hồ sơ"],
    ["Quá thời hạn", counts.overdue, "Chưa được phê duyệt"],
  ].map(([label, value, note]) => `<article class="appraisal-metric"><span>${escapeHtml(label)}</span><strong>${value}</strong><small>${escapeHtml(note)}</small></article>`).join("");
}

function renderPublicInvestmentAppraisals() {
  const search = normalizeSearchText(byId("publicInvestmentAppraisalSearch")?.value || "");
  const stage = byId("publicInvestmentAppraisalStageFilter")?.value || "";
  const status = byId("publicInvestmentAppraisalStatusFilter")?.value || "";
  const allRecords = visiblePublicInvestmentAppraisals();
  const records = allRecords.filter((record) => {
    if (stage && record.stage !== stage) return false;
    if (status && record.status !== status) return false;
    if (!search) return true;
    return normalizeSearchText([record.code, record.title, record.projectName, record.sector, record.authority].join(" ")).includes(search);
  }).sort((left, right) => String(right.updatedAt || right.createdAt || "").localeCompare(String(left.updatedAt || left.createdAt || "")));
  renderPublicInvestmentAppraisalMetrics(allRecords);
  const container = byId("publicInvestmentAppraisalList");
  if (!container) return;
  if (!records.length) {
    container.innerHTML = `<div class="empty-state">${allRecords.length ? "Không có hồ sơ phù hợp bộ lọc." : "Chưa có hồ sơ thẩm định trong phạm vi tài khoản."}</div>`;
    return;
  }
  container.innerHTML = records.slice(0, 150).map((record) => {
    const progress = publicInvestmentAppraisalProgress(record);
    const checks = normalizePublicInvestmentAppraisalChecklist(record.checklist);
    const passed = checks.filter((item) => item.status === "pass").length;
    const needsWork = checks.filter((item) => ["supplement", "fail"].includes(item.status)).length;
    const lead = personById(record.leadAppraiserId)?.name || "Chưa phân công";
    const overdue = record.dueDate && record.dueDate < gpmbWorkflowTodayIso() && !["completed", "rejected"].includes(record.status);
    return `<article class="appraisal-record">
      <div class="appraisal-record-main">
        <div class="appraisal-record-kicker"><strong>${escapeHtml(record.code)}</strong><span class="appraisal-status" data-status="${escapeHtml(record.status)}">${escapeHtml(publicInvestmentAppraisalStatusLabel(record.status))}</span>${overdue ? '<span class="appraisal-status" data-status="rejected">Quá thời hạn</span>' : ""}</div>
        <h3>${escapeHtml(record.title)}</h3>
        <div class="appraisal-record-meta"><span>Dự án: ${escapeHtml(record.projectName)}</span><span>${escapeHtml(publicInvestmentAppraisalStageLabel(record.stage))}</span><span>Nhóm ${escapeHtml(record.projectGroup)}</span></div>
        <div class="appraisal-record-progress"><span>Chủ trì: ${escapeHtml(lead)}</span><span>Hạn: ${formatDate(record.dueDate) || "Chưa đặt"}</span><span>Đã đánh giá: ${progress}%</span><span>Đạt: ${passed}</span>${needsWork ? `<span>Cần xử lý: ${needsWork}</span>` : ""}</div>
        <div class="appraisal-progress-bar" aria-label="Nội dung đã đánh giá ${progress}%, đạt ${passed}, cần xử lý ${needsWork}"><span style="width:${progress}%"></span></div>
      </div>
      <div class="appraisal-record-actions">
        <button class="ghost" type="button" data-appraisal-print="${escapeHtml(record.id)}">Báo cáo</button>
        <button type="button" data-appraisal-open="${escapeHtml(record.id)}">${canEditPublicInvestmentAppraisal(record) ? "Cập nhật" : "Xem"}</button>
        ${canDeletePublicInvestmentAppraisal(record) ? `<button class="danger ghost" type="button" data-appraisal-delete="${escapeHtml(record.id)}">Xóa</button>` : ""}
      </div>
    </article>`;
  }).join("");
}

function publicInvestmentAppraisalSelectOptions(record = null) {
  const projectSelect = byId("publicInvestmentAppraisalProjectId");
  const managedIds = new Set((state.publicInvestmentProjects || []).map((item) => String(item.projectId || "")));
  projectSelect.innerHTML = '<option value="">Chọn dự án</option>' + (state.projectCatalog || [])
    .filter((project) => managedIds.has(String(project.id || "")) || String(record?.projectId || "") === String(project.id || ""))
    .slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "vi"))
    .map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}</option>`).join("");
  const people = (state.people || []).filter(isActivePerson).slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "vi"));
  const personOptions = people.map((person) => `<option value="${escapeHtml(person.id)}">${escapeHtml(person.name)}${person.departmentId ? ` · ${escapeHtml(departmentById(person.departmentId)?.name || "")}` : ""}</option>`).join("");
  byId("publicInvestmentAppraisalLeadId").innerHTML = '<option value="">Chọn người chủ trì</option>' + personOptions;
  byId("publicInvestmentAppraisalAssigneeIds").innerHTML = personOptions;
  byId("publicInvestmentAppraisalOpinionPerson").innerHTML = '<option value="">Chọn người xử lý (tùy chọn)</option>' + personOptions;
  byId("publicInvestmentAppraisalArchiveIds").innerHTML = (state.archiveRecords || [])
    .slice().sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")))
    .slice(0, 300)
    .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.title || item.name || item.code || "Hồ sơ lưu trữ")}</option>`).join("");
  renderPublicInvestmentAppraisalTaskOptions(record?.projectId || "", record?.taskId || "");
}

function renderPublicInvestmentAppraisalTaskOptions(projectId = "", selectedId = "") {
  const select = byId("publicInvestmentAppraisalTaskId");
  if (!select) return;
  const options = (state.tasks || [])
    .filter((task) => !projectId || String(task.projectId || "") === String(projectId))
    .slice().sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .slice(0, 300);
  select.innerHTML = '<option value="">Không liên kết công việc</option>' + options.map((task) => `<option value="${escapeHtml(task.id)}">${escapeHtml(task.title || "Công việc")}</option>`).join("");
  select.value = options.some((task) => task.id === selectedId) ? selectedId : "";
}

function setPublicInvestmentAppraisalMultipleSelection(selectId, values = []) {
  const selected = new Set(values || []);
  Array.from(byId(selectId)?.options || []).forEach((option) => { option.selected = selected.has(option.value); });
}

function publicInvestmentAppraisalMultipleSelection(selectId) {
  return Array.from(byId(selectId)?.selectedOptions || []).map((option) => option.value).filter(Boolean);
}

function renderPublicInvestmentAppraisalChecklist(checklist = []) {
  const values = new Map(normalizePublicInvestmentAppraisalChecklist(checklist).map((item) => [item.id, item]));
  const groups = new Map();
  PUBLIC_INVESTMENT_APPRAISAL_CHECKLIST.forEach((template) => {
    if (!groups.has(template.group)) groups.set(template.group, []);
    groups.get(template.group).push(template);
  });
  byId("publicInvestmentAppraisalChecklist").innerHTML = [...groups.entries()].map(([group, items]) => `<section class="appraisal-checklist-group"><h4>${escapeHtml(group)}</h4>${items.map((template) => {
    const value = values.get(template.id) || { status: "pending", note: "" };
    return `<div class="appraisal-checklist-row" data-appraisal-check="${escapeHtml(template.id)}">
      <div class="appraisal-checklist-title"><strong>${escapeHtml(template.title)}</strong><small>${escapeHtml(template.basis)}</small></div>
      <select aria-label="Kết quả ${escapeHtml(template.title)}">${PUBLIC_INVESTMENT_APPRAISAL_CHECK_VALUES.map((status) => `<option value="${status}"${status === value.status ? " selected" : ""}>${escapeHtml(publicInvestmentAppraisalCheckLabel(status))}</option>`).join("")}</select>
      <input value="${escapeHtml(value.note)}" maxlength="3000" placeholder="Căn cứ, nội dung cần bổ sung..." aria-label="Ghi chú ${escapeHtml(template.title)}">
    </div>`;
  }).join("")}</section>`).join("");
}

function readPublicInvestmentAppraisalChecklist() {
  return Array.from(byId("publicInvestmentAppraisalChecklist")?.querySelectorAll("[data-appraisal-check]") || []).map((row) => ({
    id: row.dataset.appraisalCheck,
    status: row.querySelector("select")?.value || "pending",
    note: row.querySelector("input")?.value || "",
  }));
}

function collectPublicInvestmentAppraisalOpinionDrafts() {
  publicInvestmentAppraisalOpinionDrafts = Array.from(byId("publicInvestmentAppraisalOpinionList")?.querySelectorAll("[data-appraisal-opinion]") || []).map((row) => {
    const previous = publicInvestmentAppraisalOpinionDrafts.find((item) => item.id === row.dataset.appraisalOpinion) || {};
    const status = row.querySelector("select")?.value || "pending";
    return {
      ...previous,
      id: row.dataset.appraisalOpinion,
      status,
      response: row.querySelector("textarea")?.value || "",
      respondedAt: status === "received" ? previous.respondedAt || new Date().toISOString() : "",
    };
  });
  return publicInvestmentAppraisalOpinionDrafts;
}

function renderPublicInvestmentAppraisalOpinions() {
  const container = byId("publicInvestmentAppraisalOpinionList");
  if (!container) return;
  if (!publicInvestmentAppraisalOpinionDrafts.length) {
    container.innerHTML = '<div class="empty-state">Chưa có yêu cầu lấy ý kiến.</div>';
    return;
  }
  container.innerHTML = publicInvestmentAppraisalOpinionDrafts.map((item) => `<article class="appraisal-opinion-item" data-appraisal-opinion="${escapeHtml(item.id)}">
    <div><strong>${escapeHtml(item.unit || personById(item.personId)?.name || "Ý kiến phối hợp")}</strong><p>${item.personId ? `Người xử lý: ${escapeHtml(personById(item.personId)?.name || "Không xác định")} · ` : ""}Hạn phản hồi: ${formatDate(item.dueDate) || "Chưa đặt"}</p></div>
    <button class="danger ghost" type="button" data-appraisal-opinion-remove="${escapeHtml(item.id)}" aria-label="Xóa yêu cầu lấy ý kiến">Xóa</button>
    <div class="appraisal-opinion-response"><select aria-label="Trạng thái phản hồi"><option value="pending"${item.status !== "received" ? " selected" : ""}>Đang chờ</option><option value="received"${item.status === "received" ? " selected" : ""}>Đã nhận</option></select><textarea rows="2" maxlength="4000" placeholder="Nội dung phản hồi...">${escapeHtml(item.response || "")}</textarea></div>
  </article>`).join("");
}

function renderPublicInvestmentAppraisalHistory(history = []) {
  const container = byId("publicInvestmentAppraisalHistory");
  const records = normalizePublicInvestmentAppraisalHistory(history).slice().reverse();
  container.innerHTML = records.length ? records.map((item) => `<article class="appraisal-history-item"><div><strong>${escapeHtml(item.action || "Cập nhật hồ sơ")}</strong><p>${escapeHtml(item.details || "")} ${item.createdBy ? `· ${escapeHtml(item.createdBy)}` : ""} ${item.createdAt ? `· ${escapeHtml(formatDateTime(item.createdAt))}` : ""}</p></div></article>`).join("") : '<div class="empty-state">Lịch sử sẽ được ghi tự động khi lưu hồ sơ.</div>';
}

function resetPublicInvestmentAppraisalForm() {
  byId("publicInvestmentAppraisalForm")?.reset();
  byId("publicInvestmentAppraisalId").value = "";
  byId("publicInvestmentAppraisalReceivedDate").value = gpmbWorkflowTodayIso();
  byId("publicInvestmentAppraisalDueDate").value = addDaysToIsoDate(gpmbWorkflowTodayIso(), 15);
  const current = currentPerson();
  if (current?.id) byId("publicInvestmentAppraisalLeadId").value = current.id;
  publicInvestmentAppraisalOpinionDrafts = [];
  renderPublicInvestmentAppraisalChecklist([]);
  renderPublicInvestmentAppraisalOpinions();
  renderPublicInvestmentAppraisalHistory([]);
  byId("printPublicInvestmentAppraisal")?.classList.add("is-hidden");
  byId("approvePublicInvestmentAppraisal")?.classList.add("is-hidden");
  updatePublicInvestmentAppraisalProjectSummary();
  byId("publicInvestmentAppraisalDialogTitle").textContent = "Tạo hồ sơ thẩm định";
}

function updatePublicInvestmentAppraisalProjectSummary(record = null) {
  const projectId = byId("publicInvestmentAppraisalProjectId")?.value || "";
  const project = (state.publicInvestmentProjects || []).find((item) => String(item.projectId || "") === projectId);
  const catalogProject = projectById(projectId);
  const phase = window.PublicInvestmentProjects?.STAGES?.find((item) => item.id === project?.phase)?.short || "Chưa cập nhật";
  const summary = byId("publicInvestmentAppraisalProjectSummary");
  if (!summary) return;
  summary.innerHTML = project
    ? `<strong>${escapeHtml(project.code || "")} · ${escapeHtml(project.projectName || "")}</strong><span>Giai đoạn: ${escapeHtml(phase)} · Nhóm ${escapeHtml(project.projectGroup || "Chưa cập nhật")} · ${escapeHtml(project.sector || "Chưa cập nhật lĩnh vực")}</span><span>Cấp quyết định: ${escapeHtml(project.authority || "Chưa cập nhật")} · Nguồn vốn: ${escapeHtml(project.capitalSource || "Chưa cập nhật")}</span>`
    : catalogProject ? `<strong>${escapeHtml(catalogProject.name || "")}</strong><span>Hồ sơ thẩm định cũ chưa gắn Hồ sơ dự án; dữ liệu cũ được giữ nguyên.</span>`
      : '<span>Chọn dự án đã có Hồ sơ dự án để xem thông tin chung.</span>';
  if (!record && project) {
    const stage = byId("publicInvestmentAppraisalStage")?.value || "investment-decision";
    const prefix = `TD-${project.code || projectId}-${stage}`.slice(0, 74).toUpperCase();
    const used = new Set((state.publicInvestmentAppraisals || []).map((item) => String(item.code || "").toUpperCase()));
    let code = prefix;
    for (let number = 2; used.has(code); number += 1) code = `${prefix}-${number}`;
    byId("publicInvestmentAppraisalCode").value = code;
    if (!byId("publicInvestmentAppraisalTitle").value) byId("publicInvestmentAppraisalTitle").value = `Thẩm định ${project.projectName || "dự án"}`.slice(0, 240);
  }
  if (project) {
    byId("publicInvestmentAppraisalGroup").value = project.projectGroup || "C";
    byId("publicInvestmentAppraisalSector").value = project.sector || "";
    byId("publicInvestmentAppraisalAuthority").value = project.authority || "";
    byId("publicInvestmentAppraisalCapitalSource").value = project.capitalSource || "";
  }
}

function openPublicInvestmentAppraisalFormDialog(recordId = "", preferredProjectId = "") {
  if (!publicInvestmentAppraisalOnlineSyncSupported()) {
    showSystemToast("Máy chủ chưa hỗ trợ phân hệ thẩm định", "Cần triển khai Edge Function và migration phiên bản mới trước khi lưu hồ sơ online.", { tone: "warning", duration: 10000 });
    return;
  }
  const record = publicInvestmentAppraisalById(recordId);
  if (record && !canViewPublicInvestmentAppraisal(record)) {
    showSystemToast("Không có quyền xem hồ sơ", "Hồ sơ này nằm ngoài phạm vi tài khoản hiện tại.", { tone: "warning" });
    return;
  }
  if (!record && !canCreatePublicInvestmentAppraisal()) {
    showSystemToast("Không có quyền tạo hồ sơ", "Chỉ nhân sự bộ phận Thẩm định phòng KHTH được tạo hồ sơ thẩm định.", { tone: "warning" });
    return;
  }
  publicInvestmentAppraisalSelectOptions(record);
  resetPublicInvestmentAppraisalForm();
  if (!record && preferredProjectId) {
    byId("publicInvestmentAppraisalProjectId").value = preferredProjectId;
    byId("publicInvestmentAppraisalStage").value = "investment-decision";
    renderPublicInvestmentAppraisalTaskOptions(preferredProjectId, "");
  }
  if (record) {
    byId("publicInvestmentAppraisalId").value = record.id;
    byId("publicInvestmentAppraisalProjectId").value = record.projectId;
    byId("publicInvestmentAppraisalCode").value = record.code;
    byId("publicInvestmentAppraisalStage").value = record.stage;
    byId("publicInvestmentAppraisalTitle").value = record.title;
    byId("publicInvestmentAppraisalGroup").value = record.projectGroup;
    byId("publicInvestmentAppraisalSector").value = record.sector || "";
    byId("publicInvestmentAppraisalAuthority").value = record.authority || "";
    byId("publicInvestmentAppraisalCapitalSource").value = record.capitalSource || "";
    byId("publicInvestmentAppraisalConstruction").checked = record.hasConstructionComponent === true;
    byId("publicInvestmentAppraisalReceivedDate").value = record.receivedDate || "";
    byId("publicInvestmentAppraisalDueDate").value = record.dueDate || "";
    byId("publicInvestmentAppraisalStatus").value = record.status;
    byId("publicInvestmentAppraisalLeadId").value = record.leadAppraiserId || "";
    setPublicInvestmentAppraisalMultipleSelection("publicInvestmentAppraisalAssigneeIds", record.assigneeIds);
    setPublicInvestmentAppraisalMultipleSelection("publicInvestmentAppraisalArchiveIds", record.archiveRecordIds);
    renderPublicInvestmentAppraisalTaskOptions(record.projectId, record.taskId);
    renderPublicInvestmentAppraisalChecklist(record.checklist);
    publicInvestmentAppraisalOpinionDrafts = normalizePublicInvestmentAppraisalOpinions(record.opinions);
    renderPublicInvestmentAppraisalOpinions();
    byId("publicInvestmentAppraisalConclusion").value = record.conclusion || "";
    renderPublicInvestmentAppraisalHistory(record.history);
    byId("publicInvestmentAppraisalDialogTitle").textContent = canEditPublicInvestmentAppraisal(record) ? "Cập nhật hồ sơ thẩm định" : "Chi tiết hồ sơ thẩm định";
    byId("printPublicInvestmentAppraisal").classList.remove("is-hidden");
  }
  updatePublicInvestmentAppraisalProjectSummary(record);
  const editable = !record || (canEditPublicInvestmentAppraisal(record)
    && (record.status !== "completed" || isAdmin() || canConcludePublicInvestmentAppraisal(record)));
  Array.from(byId("publicInvestmentAppraisalForm")?.elements || []).forEach((element) => {
    if (["printPublicInvestmentAppraisal", "resetPublicInvestmentAppraisal"].includes(element.id)) return;
    element.disabled = !editable;
  });
  if (record || preferredProjectId) byId("publicInvestmentAppraisalProjectId").disabled = true;
  byId("savePublicInvestmentAppraisal")?.classList.toggle("is-hidden", !editable);
  byId("approvePublicInvestmentAppraisal")?.classList.toggle("is-hidden", !record || record.status !== "pending-approval" || !canConcludePublicInvestmentAppraisal(record));
  byId("resetPublicInvestmentAppraisal")?.classList.toggle("is-hidden", Boolean(record) || !editable);
  const coreEditable = !record || canCreatePublicInvestmentAppraisal();
  if (record && editable && !coreEditable) {
    [
      "publicInvestmentAppraisalProjectId",
      "publicInvestmentAppraisalCode",
      "publicInvestmentAppraisalStage",
      "publicInvestmentAppraisalTitle",
      "publicInvestmentAppraisalGroup",
      "publicInvestmentAppraisalSector",
      "publicInvestmentAppraisalAuthority",
      "publicInvestmentAppraisalCapitalSource",
      "publicInvestmentAppraisalConstruction",
      "publicInvestmentAppraisalReceivedDate",
      "publicInvestmentAppraisalDueDate",
      "publicInvestmentAppraisalLeadId",
      "publicInvestmentAppraisalAssigneeIds",
      "publicInvestmentAppraisalTaskId",
      "publicInvestmentAppraisalArchiveIds",
    ].forEach((id) => {
      const field = byId(id);
      if (field) field.disabled = true;
    });
  }
  if (record && !canConcludePublicInvestmentAppraisal(record)) {
    byId("publicInvestmentAppraisalConclusion").readOnly = true;
  }
  openModal("publicInvestmentAppraisalDialog");
}

function closePublicInvestmentAppraisalFormDialog() {
  closeModal("publicInvestmentAppraisalDialog");
}

function savePublicInvestmentAppraisal(approve = false) {
  if (!publicInvestmentAppraisalOnlineSyncSupported()) return;
  const existing = publicInvestmentAppraisalById(byId("publicInvestmentAppraisalId").value);
  if (existing && !canEditPublicInvestmentAppraisal(existing)) return;
  if (!existing && !canCreatePublicInvestmentAppraisal()) return;
  const project = projectById(byId("publicInvestmentAppraisalProjectId").value);
  const managedProject = (state.publicInvestmentProjects || []).find((item) => String(item.projectId || "") === String(project?.id || ""));
  const receivedDate = byId("publicInvestmentAppraisalReceivedDate").value;
  const dueDate = byId("publicInvestmentAppraisalDueDate").value;
  if (!project || !receivedDate || !dueDate || dueDate < receivedDate) {
    showSystemToast("Chưa thể lưu hồ sơ", "Hãy chọn dự án và kiểm tra thời hạn thẩm định không trước ngày tiếp nhận.", { tone: "warning" });
    return;
  }
  const account = currentAccount();
  const timestamp = new Date().toISOString();
  const leadId = byId("publicInvestmentAppraisalLeadId").value;
  const lead = personById(leadId);
  const requestedStatus = approve ? "completed" : byId("publicInvestmentAppraisalStatus").value;
  const conclusionScopeRecord = existing || { departmentId: lead?.departmentId || currentDepartmentId() };
  if (approve && (!existing || existing.status !== "pending-approval" || !canConcludePublicInvestmentAppraisal(conclusionScopeRecord))) {
    showSystemToast("Chưa thể phê duyệt", "Chỉ người có thẩm quyền được phê duyệt hồ sơ đã lưu ở trạng thái chờ phê duyệt.", { tone: "warning" });
    return;
  }
  const checks = readPublicInvestmentAppraisalChecklist();
  if (["pending-approval", "completed"].includes(requestedStatus)
    && (!byId("publicInvestmentAppraisalConclusion").value.trim()
      || !checks.some((item) => item.status === "pass")
      || checks.some((item) => !["pass", "na"].includes(item.status)))) {
    showSystemToast("Chưa thể kết thúc thẩm định", "Cần kết luận và đánh giá đầy đủ các nội dung checklist, với ít nhất một nội dung đạt.", { tone: "warning" });
    return;
  }
  if (["completed", "rejected"].includes(requestedStatus)
    && !(isAdmin() && existing?.status === requestedStatus)
    && !canConcludePublicInvestmentAppraisal(conclusionScopeRecord)) {
    showSystemToast("Chưa thể kết luận hồ sơ", "Chỉ Trưởng bộ phận Thẩm định phòng KHTH được phê duyệt hồ sơ thẩm định.", { tone: "warning" });
    return;
  }
  const status = requestedStatus;
  const action = approve ? "Phê duyệt thẩm định" : existing ? "Cập nhật hồ sơ thẩm định" : "Tạo hồ sơ thẩm định";
  const next = normalizePublicInvestmentAppraisals([{
    ...(existing || {}),
    id: existing?.id || `public-appraisal-${crypto.randomUUID?.() || Date.now()}`,
    projectId: project.id,
    code: byId("publicInvestmentAppraisalCode").value,
    title: byId("publicInvestmentAppraisalTitle").value,
    stage: byId("publicInvestmentAppraisalStage").value,
    projectGroup: managedProject?.projectGroup || existing?.projectGroup || "C",
    sector: managedProject?.sector ?? existing?.sector ?? "",
    authority: managedProject?.authority ?? existing?.authority ?? "",
    capitalSource: managedProject?.capitalSource ?? existing?.capitalSource ?? "",
    hasConstructionComponent: byId("publicInvestmentAppraisalConstruction").checked,
    receivedDate,
    dueDate,
    status,
    departmentId: existing?.departmentId || lead?.departmentId || currentDepartmentId(),
    leadAppraiserId: leadId,
    assigneeIds: publicInvestmentAppraisalMultipleSelection("publicInvestmentAppraisalAssigneeIds"),
    taskId: byId("publicInvestmentAppraisalTaskId").value,
    archiveRecordIds: publicInvestmentAppraisalMultipleSelection("publicInvestmentAppraisalArchiveIds"),
    checklist: checks,
    opinions: collectPublicInvestmentAppraisalOpinionDrafts(),
    conclusion: byId("publicInvestmentAppraisalConclusion").value,
    history: [...(existing?.history || []), { id: `appraisal-history-${Date.now()}`, action, details: `${publicInvestmentAppraisalStatusLabel(status)} · Checklist ${publicInvestmentAppraisalProgress({ checklist: checks })}%`, createdAt: timestamp, createdBy: account?.displayName || account?.username || "", createdById: account?.id || "" }],
    createdAt: existing?.createdAt || timestamp,
    createdBy: existing?.createdBy || account?.displayName || account?.username || "",
    createdById: existing?.createdById || account?.id || "",
    updatedAt: timestamp,
    updatedBy: account?.displayName || account?.username || "",
    updatedById: account?.id || "",
  }], state.projectCatalog)[0];
  if (!next || !next.code || !next.title || !next.leadAppraiserId) {
    showSystemToast("Chưa thể lưu hồ sơ", "Mã hồ sơ, nội dung thẩm định và người chủ trì là bắt buộc.", { tone: "warning" });
    return;
  }
  const duplicate = (state.publicInvestmentAppraisals || []).some((item) => item.id !== next.id && normalizeSearchText(item.code) === normalizeSearchText(next.code));
  if (duplicate) {
    showSystemToast("Trùng mã hồ sơ", "Mỗi hồ sơ thẩm định phải có một mã riêng.", { tone: "warning" });
    return;
  }
  const index = (state.publicInvestmentAppraisals || []).findIndex((item) => item.id === next.id);
  if (index >= 0) state.publicInvestmentAppraisals[index] = next;
  else state.publicInvestmentAppraisals = [...(state.publicInvestmentAppraisals || []), next];
  logActivity({ action, module: "Thẩm định dự án đầu tư công", targetType: "public-investment-appraisal", targetId: next.id, title: next.title, details: `${next.code} · ${next.projectName}` });
  saveState();
  closePublicInvestmentAppraisalFormDialog();
  renderPublicInvestmentAppraisals();
  window.PublicInvestmentProjects?.refreshAppraisal?.();
  showSystemToast("Đã lưu hồ sơ thẩm định", `${next.code} đã được cập nhật.`, { tone: "success" });
}

function deletePublicInvestmentAppraisal(id) {
  const record = publicInvestmentAppraisalById(id);
  if (!canDeletePublicInvestmentAppraisal(record)) return;
  if (!window.confirm(`Xóa hồ sơ ${record.code}? Thao tác này không thể hoàn tác.`)) return;
  state.publicInvestmentAppraisals = (state.publicInvestmentAppraisals || []).filter((item) => item.id !== record.id);
  registerDeletedId(record.id);
  logActivity({ action: "Xóa hồ sơ thẩm định", module: "Thẩm định dự án đầu tư công", targetType: "public-investment-appraisal", targetId: record.id, title: record.title, details: record.code });
  saveState();
  renderPublicInvestmentAppraisals();
}

function printPublicInvestmentAppraisalReport(id) {
  const record = publicInvestmentAppraisalById(id);
  if (!record || !canViewPublicInvestmentAppraisal(record)) return;
  const checklist = normalizePublicInvestmentAppraisalChecklist(record.checklist);
  const reportWindow = window.open("", "_blank", "width=1100,height=800");
  if (!reportWindow) {
    showSystemToast("Không thể mở báo cáo", "Trình duyệt đang chặn cửa sổ báo cáo. Hãy cho phép popup rồi thử lại.", { tone: "warning" });
    return;
  }
  reportWindow.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${escapeHtml(record.code)} - Báo cáo thẩm định</title><style>body{font-family:Arial,sans-serif;color:#17283a;margin:28px;line-height:1.45}h1{font-size:24px;margin:4px 0}h2{font-size:17px;margin-top:24px;border-bottom:1px solid #b9c9d4;padding-bottom:5px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin-top:18px}.meta div{border-bottom:1px dotted #ccd6dd;padding:4px 0}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:13px}th,td{border:1px solid #bccbd5;padding:7px;text-align:left;vertical-align:top}th{background:#edf4f6}.result{font-weight:700}.footer{margin-top:30px;text-align:right}@media print{body{margin:12mm}.no-print{display:none}}</style></head><body><p>PHÂN HỆ THẨM ĐỊNH DỰ ÁN ĐẦU TƯ CÔNG</p><h1>BÁO CÁO THẨM ĐỊNH</h1><strong>${escapeHtml(record.title)}</strong><div class="meta"><div>Mã hồ sơ: <b>${escapeHtml(record.code)}</b></div><div>Trạng thái: <b>${escapeHtml(publicInvestmentAppraisalStatusLabel(record.status))}</b></div><div>Dự án: ${escapeHtml(record.projectName)}</div><div>Giai đoạn: ${escapeHtml(publicInvestmentAppraisalStageLabel(record.stage))}</div><div>Nhóm dự án: ${escapeHtml(record.projectGroup)}</div><div>Thời hạn: ${escapeHtml(formatDate(record.dueDate))}</div><div>Chủ trì: ${escapeHtml(personById(record.leadAppraiserId)?.name || "")}</div><div>Nguồn vốn: ${escapeHtml(record.capitalSource || "Chưa cập nhật")}</div></div><h2>Kết quả checklist</h2><table><thead><tr><th>Nhóm</th><th>Nội dung</th><th>Kết quả</th><th>Ghi chú / căn cứ</th></tr></thead><tbody>${PUBLIC_INVESTMENT_APPRAISAL_CHECKLIST.map((template) => { const value = checklist.find((item) => item.id === template.id); return `<tr><td>${escapeHtml(template.group)}</td><td>${escapeHtml(template.title)}</td><td class="result">${escapeHtml(publicInvestmentAppraisalCheckLabel(value?.status))}</td><td>${escapeHtml(value?.note || "")}</td></tr>`; }).join("")}</tbody></table><h2>Kết luận / kiến nghị</h2><p>${escapeHtml(record.conclusion || "Chưa có kết luận.").replace(/\n/g, "<br>")}</p><p class="footer">Người xuất: ${escapeHtml(currentAccount()?.displayName || "")}<br>${escapeHtml(formatDateTime(new Date().toISOString()))}</p></body></html>`);
  reportWindow.document.close();
  reportWindow.onafterprint = () => reportWindow.close();
  window.setTimeout(() => { reportWindow.focus(); reportWindow.print(); }, 350);
}
