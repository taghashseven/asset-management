function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? escapeHtml(value) : date.toLocaleDateString();
}

function localDateString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function renderRecordFields(record = {}) {
  const specifications = record.specifications
    ? JSON.stringify(record.specifications, null, 2)
    : "";
  const date = String(record.decommission_date || localDateString()).slice(0, 10);

  return `
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="text-sm font-medium text-slate-700">Item name *
        <input name="item_name" required maxlength="255" value="${escapeHtml(record.item_name || "")}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Serial number
        <input name="serial_number" value="${escapeHtml(record.serial_number || "")}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Decommission date *
        <input name="decommission_date" type="date" required value="${escapeHtml(date)}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Condition
        <input name="condition" value="${escapeHtml(record.condition || "")}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
      </label>
      <label class="text-sm font-medium text-slate-700">Reason
        <input name="reason" value="${escapeHtml(record.reason || "")}" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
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
      <textarea name="description" rows="3" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">${escapeHtml(record.description || "")}</textarea>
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

function renderRecord(record) {
  const images = (record.images || []).map(image => `
    <a href="${escapeHtml(image.image_path)}" target="_blank" rel="noopener noreferrer" class="block">
      <img src="${escapeHtml(image.image_path)}" alt="Photo of ${escapeHtml(record.item_name)}" loading="lazy" class="h-20 w-20 rounded-lg border border-slate-200 object-cover">
    </a>
  `).join("");
  const specifications = record.specifications
    ? `<pre class="mt-2 overflow-x-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600">${escapeHtml(JSON.stringify(record.specifications, null, 2))}</pre>`
    : "";
  const linkedAsset = record.asset_type && record.asset_id
    ? `${escapeHtml(record.asset_type.replaceAll("_", " "))} #${escapeHtml(record.asset_id)}`
    : "Standalone record";
  const marketValue = record.estimated_market_value == null
    ? "—"
    : `${escapeHtml(record.currency)} ${Number(record.estimated_market_value).toLocaleString()}`;

  return `
    <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="text-lg font-semibold text-slate-900">${escapeHtml(record.item_name)}</h2>
          <p class="mt-1 text-sm text-slate-500">${linkedAsset} · Decommissioned ${formatDate(record.decommission_date)}</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Record #${escapeHtml(record.decommissioning_id)}</span>
          <button type="button" data-edit-toggle class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" aria-expanded="false">Edit</button>
        </div>
      </div>
      <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div><dt class="text-xs font-medium uppercase text-slate-500">Serial number</dt><dd class="mt-1 text-slate-800">${escapeHtml(record.serial_number || "—")}</dd></div>
        <div><dt class="text-xs font-medium uppercase text-slate-500">Condition</dt><dd class="mt-1 text-slate-800">${escapeHtml(record.condition || "—")}</dd></div>
        <div><dt class="text-xs font-medium uppercase text-slate-500">Estimated value</dt><dd class="mt-1 text-slate-800">${marketValue}</dd></div>
        <div><dt class="text-xs font-medium uppercase text-slate-500">Reason</dt><dd class="mt-1 text-slate-800">${escapeHtml(record.reason || "—")}</dd></div>
      </dl>
      ${record.description ? `<p class="mt-4 whitespace-pre-wrap text-sm text-slate-600">${escapeHtml(record.description)}</p>` : ""}
      ${specifications}
      ${images ? `<div class="mt-4 flex flex-wrap gap-2">${images}</div>` : ""}
      <form data-record-id="${escapeHtml(record.decommissioning_id)}" data-edit-form class="hidden mt-5 space-y-4 border-t border-slate-200 pt-5">
        <p class="text-sm text-slate-600">Existing photos are kept. Any new photos you add will be attached to this record.</p>
        <div data-form-message class="hidden rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert"></div>
        ${renderRecordFields(record)}
        <div class="flex gap-2">
          <button type="submit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">Save changes</button>
          <button type="button" data-edit-cancel class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        </div>
      </form>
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

  try {
    const response = await fetch("/api/decommissioning");
    const records = await response.json();
    if (!response.ok) throw new Error(records.error || `HTTP ${response.status}`);

    container.innerHTML = `
      <div class="mx-auto max-w-6xl space-y-5">
        <header class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-sm font-semibold uppercase tracking-wide text-blue-700">Asset lifecycle</p>
            <h1 class="text-2xl font-bold text-slate-900">Decommissioned assets</h1>
            <p class="mt-1 text-sm text-slate-600">Assets recorded as taken out of service.</p>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-sm text-slate-600">${records.length} ${records.length === 1 ? "record" : "records"}</span>
            <button type="button" id="refreshDecommissioning" class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Refresh</button>
          </div>
        </header>
        ${notice ? `<p role="status" class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">${escapeHtml(notice)}</p>` : ""}
        <form id="decommissioningForm" class="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 class="text-lg font-semibold text-slate-900">Add a decommissioned item</h2>
            <p class="mt-1 text-sm text-slate-600">This creates a standalone record and does not require the item to exist in inventory.</p>
          </div>
          <div data-form-message class="hidden rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert"></div>
          ${renderRecordFields()}
          <button type="submit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">Add standalone record</button>
        </form>
        ${records.length
          ? `<div class="space-y-4">${records.map(renderRecord).join("")}</div>`
          : `<div class="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm"><p class="text-lg font-semibold text-slate-800">No decommissioned assets recorded</p><p class="mt-1 text-sm text-slate-600">Add a standalone record above, or use the decommissioning API.</p></div>`
        }
      </div>
    `;

    container.onclick = event => {
      const refreshButton = event.target.closest("#refreshDecommissioning");
      if (refreshButton) {
        render(container);
        return;
      }

      const editButton = event.target.closest("[data-edit-toggle]");
      if (editButton) {
        const form = editButton.closest("article").querySelector("[data-edit-form]");
        const expanded = form.classList.toggle("hidden") === false;
        editButton.setAttribute("aria-expanded", String(expanded));
        return;
      }

      const cancelButton = event.target.closest("[data-edit-cancel]");
      if (cancelButton) {
        const form = cancelButton.closest("[data-edit-form]");
        form.classList.add("hidden");
        form.closest("article").querySelector("[data-edit-toggle]").setAttribute("aria-expanded", "false");
      }
    };
    container.onsubmit = event => {
      const form = event.target.closest("#decommissioningForm, [data-edit-form]");
      if (!form) return;
      event.preventDefault();
      return submitRecordForm(form, container);
    };
  } catch (error) {
    container.innerHTML = `<div class="rounded-xl border border-rose-200 bg-white p-6 text-rose-700">Could not load decommissioned assets: ${escapeHtml(error.message)}</div>`;
  }
}
