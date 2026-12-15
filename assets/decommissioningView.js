function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function displayValue(value, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "string") {
    const entries = value.split(",").map(entry => entry.trim());
    if (entries.every(entry => entry === "[object Object]")) {
      return `${entries.length} entries (object details were not saved)`;
    }
  }
  if (Array.isArray(value)) {
    return value.some(entry => entry !== null && typeof entry === "object")
      ? `${value.length} entries`
      : value.map(entry => displayValue(entry, "")).join(", ");
  }
  if (typeof value === "object") return `${Object.keys(value).length} fields`;
  return String(value);
}

function fieldInputValue(value) {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value) : displayValue(value, "");
}

function renderDisplayValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value !== "object") return escapeHtml(displayValue(value));

  return `
    <details class="max-w-full">
      <summary class="cursor-pointer text-indigo-700 hover:text-indigo-900">${escapeHtml(displayValue(value))}</summary>
      <div class="mt-2">${renderStructuredValue(value)}</div>
    </details>
  `;
}

function renderStructuredValue(value) {
  if (value === null || value === undefined || value === "") {
    return `<span class="text-slate-400">—</span>`;
  }

  if (Array.isArray(value)) {
    if (!value.length) return `<span class="text-slate-400">No entries</span>`;
    if (!value.some(entry => entry !== null && typeof entry === "object")) {
      return `<div class="flex flex-wrap gap-2">${value.map(entry => `<span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">${escapeHtml(displayValue(entry, ""))}</span>`).join("")}</div>`;
    }
    return `<div class="grid gap-3 md:grid-cols-2">${value.map((entry, index) => `
      <article class="rounded-lg border border-slate-200 bg-white p-3">
        <h4 class="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">Item ${index + 1}</h4>
        ${renderStructuredValue(entry)}
      </article>
    `).join("")}</div>`;
  }

  if (typeof value === "object") {
    const fields = Object.entries(value);
    if (!fields.length) return `<span class="text-slate-400">No details</span>`;
    return `
      <dl class="grid gap-2 sm:grid-cols-2">
        ${fields.map(([name, fieldValue]) => `
          <div class="min-w-0 rounded-lg bg-white p-3">
            <dt class="text-xs font-medium uppercase tracking-wide text-slate-500">${escapeHtml(name.replaceAll("_", " ").replaceAll("-", " "))}</dt>
            <dd class="mt-1 break-words text-sm text-slate-800">${renderStructuredValue(fieldValue)}</dd>
          </div>
        `).join("")}
      </dl>
    `;
  }

  return escapeHtml(displayValue(value));
}

function formatStructuredValue(value) {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value !== "string") return JSON.stringify(value, null, 2);

  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return displayValue(value, "");
  }
}

function formatDate(value) {
  if (!value) return "—";
  const dateValue = String(value).slice(0, 10);
  const date = new Date(`${dateValue}T00:00:00`);
  return Number.isNaN(date.getTime()) ? escapeHtml(displayValue(value)) : date.toLocaleDateString();
}

function localDateString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function renderRecordFields(record = {}) {
  const specifications = formatStructuredValue(record.specifications);
  const date = String(record.decommission_date || localDateString()).slice(0, 10);

  return `
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="text-sm font-medium text-slate-700">Item name *
        <input name="item_name" required maxlength="255" value="${escapeHtml(fieldInputValue(record.item_name))}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Serial number
        <input name="serial_number" value="${escapeHtml(fieldInputValue(record.serial_number))}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Decommission date *
        <input name="decommission_date" type="date" required value="${escapeHtml(date)}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Condition
        <input name="condition" value="${escapeHtml(fieldInputValue(record.condition))}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Reason
        <input name="reason" value="${escapeHtml(fieldInputValue(record.reason))}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <div class="grid grid-cols-2 gap-3">
        <label class="text-sm font-medium text-slate-700">Estimated value
          <input name="estimated_market_value" type="number" min="0" step="any" value="${escapeHtml(record.estimated_market_value ?? "")}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
        </label>
        <label class="text-sm font-medium text-slate-700">Currency
          <input name="currency" maxlength="10" placeholder="e.g. USD" value="${escapeHtml(record.currency || "")}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
        </label>
      </div>
    </div>
    <label class="block text-sm font-medium text-slate-700">Description
      <textarea name="description" rows="3" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">${escapeHtml(fieldInputValue(record.description))}</textarea>
    </label>
    <label class="block text-sm font-medium text-slate-700">Specifications (JSON, optional)
      <textarea name="specifications" rows="3" placeholder='{"category":"Furniture"}' class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm">${escapeHtml(specifications)}</textarea>
    </label>
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="block text-sm font-medium text-slate-700">Take a photo
        <input name="images" type="file" accept="image/*" capture="environment" class="mt-1 block w-full text-sm text-slate-600">
      </label>
      <label class="block text-sm font-medium text-slate-700">Add photos from device
        <input name="images" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif" multiple class="mt-1 block w-full text-sm text-slate-600">
      </label>
    </div>
    <p class="text-xs text-slate-500">JPEG, PNG, WebP, GIF, AVIF, HEIC, or HEIF; up to 50 photos per save.</p>
  `;
}

function renderRecord(record, viewMode = "list") {
  const images = (record.images || []).map((image, index) => `
    <button type="button" data-gallery-record="${escapeHtml(displayValue(record.decommissioning_id))}" data-gallery-index="${index}" aria-label="View photo of ${escapeHtml(displayValue(record.item_name))}" class="block rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
      <img src="${escapeHtml(displayValue(image.image_path, ""))}" alt="Photo of ${escapeHtml(displayValue(record.item_name))}" loading="lazy" class="h-20 w-20 rounded-lg border border-slate-200 object-cover">
    </button>
  `);
  const specifications = record.specifications
    ? `<details class="mt-4 rounded-lg bg-slate-50 p-3"><summary class="cursor-pointer text-sm font-semibold text-slate-700">Specifications · ${escapeHtml(displayValue(record.specifications))}</summary><div class="mt-3 border-t border-slate-200 pt-3">${renderStructuredValue(record.specifications)}</div></details>`
    : "";
  const linkedAsset = record.asset_type && record.asset_id
    ? `${escapeHtml(displayValue(record.asset_type).replaceAll("_", " "))} #${escapeHtml(displayValue(record.asset_id))}`
    : "Standalone record";
  const estimatedValue = Number(record.estimated_market_value);
  const marketValue = record.estimated_market_value == null || !Number.isFinite(estimatedValue)
    ? "—"
    : `${escapeHtml(displayValue(record.currency))} ${estimatedValue.toLocaleString()}`;

  return `
    <article class="rounded-2xl border border-slate-200 border-l-4 border-l-indigo-500 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6 ${viewMode === "list" ? "flex flex-col gap-4 sm:flex-row" : ""}">
      ${(record.images || []).length
        ? `<div class="flex shrink-0 flex-wrap gap-2 ${viewMode === "list" ? "sm:w-20" : ""}">${viewMode === "list" ? images.slice(0, 1).join("") : images.join("")}${viewMode === "list" && images.length > 1 ? `<span class="w-20 text-center text-xs text-slate-500">${images.length} photos</span>` : ""}</div>`
        : viewMode === "list" ? `<div class="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">No photo</div>` : ""
      }
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h3 class="text-lg font-semibold text-slate-900">${escapeHtml(displayValue(record.item_name))}</h3>
            <p class="mt-1 text-sm text-slate-500">${linkedAsset} · Decommissioned ${formatDate(record.decommission_date)}</p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <span class="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">Record #${escapeHtml(displayValue(record.decommissioning_id))}</span>
            <button type="button" data-edit-id="${escapeHtml(displayValue(record.decommissioning_id))}" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Edit</button>
          </div>
        </div>
        <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt class="text-xs font-medium uppercase text-slate-500">Serial number</dt><dd class="mt-1 break-words text-slate-800">${renderDisplayValue(record.serial_number)}</dd></div>
          <div><dt class="text-xs font-medium uppercase text-slate-500">Condition</dt><dd class="mt-1 text-slate-800">${renderDisplayValue(record.condition)}</dd></div>
          <div><dt class="text-xs font-medium uppercase text-slate-500">Estimated value</dt><dd class="mt-1 text-slate-800">${marketValue}</dd></div>
          <div><dt class="text-xs font-medium uppercase text-slate-500">Reason</dt><dd class="mt-1 text-slate-800">${renderDisplayValue(record.reason)}</dd></div>
        </dl>
        ${record.description ? `<div class="mt-4 whitespace-pre-wrap text-sm text-slate-600">${renderDisplayValue(record.description)}</div>` : ""}
        ${specifications}
      </div>
    </article>
  `;
}

function createFormData(form) {
  const formData = new FormData(form);
  formData.delete("images");
  for (const input of form.querySelectorAll('input[type="file"][name="images"]')) {
    for (const file of input.files) {
      if (file.name) formData.append("images", file);
    }
  }
  return formData;
}

async function submitRecordForm(form, container) {
  const message = form.querySelector("[data-form-message]") || document.getElementById("decommissioningFormMessage");
  const submitButton = form.querySelector('button[type="submit"]');
  const formData = createFormData(form);

  if (formData.get("estimated_market_value") && !String(formData.get("currency") || "").trim()) {
    message.textContent = "Enter a currency when providing an estimated value.";
    message.classList.remove("hidden");
    form.elements.currency.focus();
    return;
  }

  submitButton.disabled = true;
  message.classList.add("hidden");
  const recordId = form.dataset.recordId;
  try {
    const response = await fetch(recordId
      ? `/api/decommissioning/${encodeURIComponent(recordId)}`
      : "/api/decommissioning", {
      method: recordId ? "PUT" : "POST",
      body: formData
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
    await render(container, recordId ? "Decommissioning record updated." : "Standalone decommissioning record added.");
  } catch (error) {
    message.textContent = `Could not ${recordId ? "update" : "add"} record: ${error.message}`;
    message.classList.remove("hidden");
  } finally {
    submitButton.disabled = false;
  }
}

export async function render(container, notice = "") {
  container.innerHTML = `<div class="p-8 text-slate-500">Loading decommissioned assets…</div>`;
  const statusNotice = typeof notice === "string" ? notice : "";
  const viewMode = container.dataset.decommissioningViewMode === "grid" ? "grid" : "list";

  try {
    const response = await fetch("/api/decommissioning");
    const records = await response.json();
    if (!response.ok) throw new Error(records.error || `HTTP ${response.status}`);

    container.innerHTML = `
      <div class="mx-auto max-w-6xl space-y-6 pb-8">
        <header class="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-lg sm:p-8">
          <div>
            <p class="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-200">Asset lifecycle</p>
            <h1 class="mt-2 text-3xl font-bold tracking-tight">Decommissioned assets</h1>
            <p class="mt-2 max-w-2xl text-sm text-indigo-100">A clear record of items taken out of service, with their condition, value, and photos.</p>
          </div>
          <div class="flex items-center gap-3">
            <div class="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-center">
              <p class="text-2xl font-bold">${records.length}</p>
              <p class="text-xs font-medium text-indigo-100">${records.length === 1 ? "record" : "records"}</p>
            </div>
            <button type="button" id="refreshDecommissioning" class="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-950 transition hover:bg-indigo-50">Refresh list</button>
          </div>
        </header>
        ${statusNotice ? `<p role="status" class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">${escapeHtml(statusNotice)}</p>` : ""}
        <details ${records.length ? "" : "open"} class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 transition hover:bg-slate-50 sm:px-6">
            <span>
              <span class="block font-semibold text-slate-900">Add a decommissioned item</span>
              <span class="mt-1 block text-sm text-slate-500">Standalone records are allowed; no inventory link is needed.</span>
            </span>
            <span class="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">+ Add item</span>
          </summary>
          <form id="decommissioningForm" class="space-y-4 border-t border-slate-200 p-5 sm:p-6">
            <div data-form-message class="hidden rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert"></div>
            ${renderRecordFields()}
            <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">Save item</button>
          </form>
        </details>
        <section class="space-y-4">
          <div class="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 class="text-xl font-bold text-slate-900">Records</h2>
              <p class="mt-1 text-sm text-slate-500">Review details or edit a record at any time.</p>
            </div>
            ${records.length ? `<div class="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1" role="group" aria-label="Choose record layout">
              <button type="button" data-view-mode="list" aria-pressed="${viewMode === "list"}" class="rounded-md px-3 py-1.5 text-sm font-semibold ${viewMode === "list" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}">List</button>
              <button type="button" data-view-mode="grid" aria-pressed="${viewMode === "grid"}" class="rounded-md px-3 py-1.5 text-sm font-semibold ${viewMode === "grid" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}">Grid</button>
            </div>` : ""}
          </div>
          ${records.length
            ? `<div id="decommissioningRecordsList" class="${viewMode === "list" ? "space-y-4" : "grid gap-4 md:grid-cols-2"}">${records.map(record => renderRecord(record, viewMode)).join("")}</div>`
            : `<div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"><div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-xl text-indigo-700">+</div><p class="mt-3 font-semibold text-slate-900">No decommissioned assets yet</p><p class="mt-1 text-sm text-slate-500">Add your first item above to start the register.</p></div>`
          }
        </section>
        <dialog id="decommissioningEditDialog" aria-labelledby="decommissioningEditTitle" class="max-h-[90vh] w-11/12 max-w-3xl overflow-y-auto rounded-2xl border-0 bg-white p-0 shadow-2xl backdrop:bg-slate-950/60">
          <div class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-indigo-700">Update record</p>
              <h2 id="decommissioningEditTitle" class="text-xl font-bold text-slate-900">Edit decommissioned item</h2>
            </div>
            <button type="button" data-close-edit aria-label="Close edit dialog" class="rounded-lg p-2 text-xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900">×</button>
          </div>
          <div id="decommissioningEditContent"></div>
        </dialog>
        <dialog id="decommissioningGalleryDialog" aria-label="Item photo gallery" class="w-11/12 max-w-4xl overflow-hidden rounded-2xl border-0 bg-slate-950 p-0 text-white shadow-2xl backdrop:bg-slate-950/80">
          <div class="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3">
            <p id="decommissioningGalleryCaption" class="text-sm font-medium"></p>
            <button type="button" data-close-gallery aria-label="Close photo gallery" class="rounded-lg p-2 text-2xl leading-none text-slate-300 hover:bg-white/10 hover:text-white">×</button>
          </div>
          <div class="flex items-center justify-center gap-3 p-4 sm:gap-6 sm:p-6">
            <button type="button" data-gallery-previous aria-label="Previous photo" class="rounded-lg bg-white/10 px-4 py-3 text-xl hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40">‹</button>
            <img id="decommissioningGalleryImage" alt="" class="max-h-[70vh] max-w-full object-contain">
            <button type="button" data-gallery-next aria-label="Next photo" class="rounded-lg bg-white/10 px-4 py-3 text-xl hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40">›</button>
          </div>
        </dialog>
      </div>
    `;

    const galleryDialog = container.querySelector("#decommissioningGalleryDialog");
    let galleryRecordId = null;
    let galleryIndex = 0;
    const updateGallery = () => {
      const record = records.find(item => String(item.decommissioning_id) === galleryRecordId);
      if (!record || !record.images?.length) return;
      const image = record.images[galleryIndex];
      container.querySelector("#decommissioningGalleryImage").src = image.image_path;
      container.querySelector("#decommissioningGalleryImage").alt = `Photo ${galleryIndex + 1} of ${displayValue(record.item_name)}`;
      container.querySelector("#decommissioningGalleryCaption").textContent = `${displayValue(record.item_name)} · Photo ${galleryIndex + 1} of ${record.images.length}`;
      galleryDialog.querySelector("[data-gallery-previous]").disabled = galleryIndex === 0;
      galleryDialog.querySelector("[data-gallery-next]").disabled = galleryIndex === record.images.length - 1;
    };

    container.onclick = event => {
      const refreshButton = event.target.closest("#refreshDecommissioning");
      if (refreshButton) {
        render(container);
        return;
      }

      const viewModeButton = event.target.closest("[data-view-mode]");
      if (viewModeButton) {
        container.dataset.decommissioningViewMode = viewModeButton.dataset.viewMode;
        const selectedViewMode = viewModeButton.dataset.viewMode;
        container.querySelector("#decommissioningRecordsList").className = selectedViewMode === "list" ? "space-y-4" : "grid gap-4 md:grid-cols-2";
        container.querySelector("#decommissioningRecordsList").innerHTML = records.map(record => renderRecord(record, selectedViewMode)).join("");
        for (const button of container.querySelectorAll("[data-view-mode]")) {
          const selected = button.dataset.viewMode === selectedViewMode;
          button.setAttribute("aria-pressed", String(selected));
          button.className = `rounded-md px-3 py-1.5 text-sm font-semibold ${selected ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`;
        }
        return;
      }

      const galleryButton = event.target.closest("[data-gallery-record]");
      if (galleryButton) {
        galleryRecordId = galleryButton.dataset.galleryRecord;
        galleryIndex = Number(galleryButton.dataset.galleryIndex);
        updateGallery();
        galleryDialog.showModal();
        return;
      }

      if (event.target.closest("[data-gallery-previous]")) {
        galleryIndex -= 1;
        updateGallery();
        return;
      }

      if (event.target.closest("[data-gallery-next]")) {
        galleryIndex += 1;
        updateGallery();
        return;
      }

      if (event.target.closest("[data-close-gallery]") || (event.target === galleryDialog)) {
        galleryDialog.close();
        return;
      }

      const editButton = event.target.closest("[data-edit-id]");
      if (editButton) {
        const record = records.find(item => String(item.decommissioning_id) === editButton.dataset.editId);
        if (!record) return;
        const dialog = container.querySelector("#decommissioningEditDialog");
        dialog.querySelector("#decommissioningEditContent").innerHTML = `
          <form id="decommissioningEditForm" data-record-id="${escapeHtml(displayValue(record.decommissioning_id))}" class="space-y-4 p-5 sm:p-7">
            <p class="text-sm font-semibold text-indigo-700">Record ID #${escapeHtml(displayValue(record.decommissioning_id))}</p>
            <p class="text-sm text-slate-600">Existing photos are kept. New photos will be added to this record.</p>
            <div data-form-message class="hidden rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert"></div>
            ${renderRecordFields(record)}
            <div class="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button type="button" data-close-edit class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">Save changes</button>
            </div>
          </form>
        `;
        dialog.showModal();
        return;
      }

      const closeButton = event.target.closest("[data-close-edit]");
      if (closeButton) {
        closeButton.closest("dialog").close();
        return;
      }

      const dialog = event.target.closest("#decommissioningEditDialog");
      if (dialog && event.target === dialog) {
        dialog.close();
      }
    };
    galleryDialog.onkeydown = event => {
      if (event.key === "ArrowLeft" && galleryIndex > 0) {
        galleryIndex -= 1;
        updateGallery();
      } else if (event.key === "ArrowRight" && galleryIndex < (records.find(item => String(item.decommissioning_id) === galleryRecordId)?.images.length || 0) - 1) {
        galleryIndex += 1;
        updateGallery();
      }
    };
    container.onsubmit = event => {
      const form = event.target.closest("#decommissioningForm, #decommissioningEditForm");
      if (!form) return;
      event.preventDefault();
      return submitRecordForm(form, container);
    };
  } catch (error) {
    container.innerHTML = `<div class="rounded-xl border border-rose-200 bg-white p-6 text-rose-700">Could not load decommissioned assets: ${escapeHtml(error.message)}</div>`;
  }
}
