const sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
const $ = s => document.querySelector(s);

let offers = [];
let pages = [];
let toastTimer;

function toast(msg, isErr) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "show" + (isErr ? " err" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ""), 3500);
}

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(x => x != null));
  return el;
}

/* ---------- Изображения ---------- */

async function compress(file, maxW, quality) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bmp.width);
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) =>
    c.toBlob(b => (b ? res(b) : rej(new Error("Неуспешна компресия"))), "image/webp", quality)
  );
}

async function upload(blob, folder) {
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
  const { error } = await sb.storage.from("media").upload(path, blob, {
    contentType: "image/webp",
    cacheControl: "31536000"
  });
  if (error) throw error;
  return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
}

async function removeFile(url) {
  if (!url) return;
  const part = url.split("/object/public/media/")[1];
  if (part) await sb.storage.from("media").remove([decodeURIComponent(part)]);
}

async function move(table, list, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= list.length) return false;
  const arr = [...list];
  [arr[i], arr[j]] = [arr[j], arr[i]];
  const res = await Promise.all(
    arr.map((r, idx) => sb.from(table).update({ sort_order: idx }).eq("id", r.id))
  );
  const bad = res.find(r => r.error);
  if (bad) { toast(bad.error.message, true); return false; }
  return true;
}

/* ---------- Оферти ---------- */

async function loadOffers() {
  const { data, error } = await sb.from("offers").select("*").order("sort_order");
  if (error) return toast(error.message, true);
  offers = data;
  const box = $("#offersList");
  box.replaceChildren();
  if (!data.length) box.append(h("p", { class: "muted" }, "Все още няма оферти."));
  data.forEach((o, i) => box.append(offerCard(o, i)));
}

function offerCard(o, i) {
  const title = h("input", { value: o.title, placeholder: "Заглавие" });
  const desc = h("textarea", { value: o.description || "", rows: 2, placeholder: "Описание" });
  const price = h("input", { value: o.price || "", placeholder: "Цена, напр. 4,50 €/кг" });
  const active = h("input", { type: "checkbox", checked: o.active });
  const file = h("input", { type: "file", accept: "image/*" });

  const save = h("button", {
    onclick: async () => {
      try {
        const patch = {
          title: title.value.trim(),
          description: desc.value.trim() || null,
          price: price.value.trim() || null,
          active: active.checked
        };
        if (!patch.title) throw new Error("Заглавието е задължително");
        let oldUrl = null;
        if (file.files[0]) {
          patch.image_url = await upload(await compress(file.files[0], 1200, 0.82), "offers");
          oldUrl = o.image_url;
        }
        const { error } = await sb.from("offers").update(patch).eq("id", o.id);
        if (error) throw error;
        await removeFile(oldUrl);
        toast("Запазено");
        loadOffers();
      } catch (e) { toast(e.message, true); }
    }
  }, "Запази");

  const del = h("button", {
    class: "danger",
    onclick: async () => {
      if (!confirm("Да изтрия ли тази оферта?")) return;
      const { error } = await sb.from("offers").delete().eq("id", o.id);
      if (error) return toast(error.message, true);
      await removeFile(o.image_url);
      toast("Изтрито");
      loadOffers();
    }
  }, "Изтрий");

  const up = h("button", { class: "ghost", disabled: i === 0, onclick: async () => { if (await move("offers", offers, i, -1)) loadOffers(); } }, "↑");
  const down = h("button", { class: "ghost", disabled: i === offers.length - 1, onclick: async () => { if (await move("offers", offers, i, 1)) loadOffers(); } }, "↓");

  return h("div", { class: "card offer" },
    o.image_url ? h("img", { class: "thumb", src: o.image_url, alt: "" }) : h("div", { class: "thumb" }),
    h("div", {},
      title, desc, price,
      h("label", { class: "check" }, active, "Показвай в сайта"),
      h("div", { class: "muted" }, "Смяна на снимката:"), file,
      h("div", { class: "row" }, save, up, down, del)
    )
  );
}

$("#addOfferBtn").onclick = async () => {
  const btn = $("#addOfferBtn");
  try {
    const title = $("#newTitle").value.trim();
    if (!title) throw new Error("Заглавието е задължително");
    btn.disabled = true;
    const f = $("#newImage").files[0];
    const image_url = f ? await upload(await compress(f, 1200, 0.82), "offers") : null;
    const sort_order = offers.length ? Math.max(...offers.map(o => o.sort_order)) + 1 : 0;
    const { error } = await sb.from("offers").insert({
      title,
      description: $("#newDesc").value.trim() || null,
      price: $("#newPrice").value.trim() || null,
      image_url,
      sort_order
    });
    if (error) throw error;
    $("#newTitle").value = "";
    $("#newDesc").value = "";
    $("#newPrice").value = "";
    $("#newImage").value = "";
    toast("Офертата е добавена");
    loadOffers();
  } catch (e) { toast(e.message, true); }
  btn.disabled = false;
};

/* ---------- Брошура ---------- */

async function loadPages() {
  const { data, error } = await sb.from("brochure_pages").select("*").order("sort_order");
  if (error) return toast(error.message, true);
  pages = data;
  const box = $("#pagesList");
  box.replaceChildren();
  if (!data.length) box.append(h("p", { class: "muted" }, "Все още няма страници."));
  data.forEach((p, i) => {
    box.append(h("div", { class: "card page" },
      h("img", { src: p.image_url, alt: "Страница " + (i + 1), loading: "lazy" }),
      h("div", { class: "muted" }, "Страница " + (i + 1)),
      h("div", { class: "row" },
        h("button", { class: "ghost", disabled: i === 0, onclick: async () => { if (await move("brochure_pages", pages, i, -1)) loadPages(); } }, "←"),
        h("button", { class: "ghost", disabled: i === pages.length - 1, onclick: async () => { if (await move("brochure_pages", pages, i, 1)) loadPages(); } }, "→"),
        h("button", {
          class: "danger",
          onclick: async () => {
            if (!confirm("Да изтрия ли тази страница?")) return;
            const { error } = await sb.from("brochure_pages").delete().eq("id", p.id);
            if (error) return toast(error.message, true);
            await removeFile(p.image_url);
            toast("Изтрито");
            loadPages();
          }
        }, "✕")
      )
    ));
  });
}

$("#addPagesBtn").onclick = async () => {
  const btn = $("#addPagesBtn");
  const files = [...$("#pagesInput").files];
  if (!files.length) return toast("Избери поне една снимка", true);
  btn.disabled = true;
  try {
    let order = pages.length ? Math.max(...pages.map(p => p.sort_order)) + 1 : 0;
    for (let k = 0; k < files.length; k++) {
      toast(`Качвам ${k + 1} от ${files.length}...`);
      const url = await upload(await compress(files[k], 1600, 0.8), "brochure");
      const { error } = await sb.from("brochure_pages").insert({ image_url: url, sort_order: order++ });
      if (error) throw error;
    }
    $("#pagesInput").value = "";
    toast("Страниците са качени");
    loadPages();
  } catch (e) { toast(e.message, true); }
  btn.disabled = false;
};

/* ---------- Вход ---------- */

function render(session) {
  $("#login").hidden = !!session;
  $("#app").hidden = !session;
  $("#logoutBtn").hidden = !session;
  if (session) { loadOffers(); loadPages(); }
}

$("#loginBtn").onclick = async () => {
  const { error } = await sb.auth.signInWithPassword({
    email: $("#email").value.trim(),
    password: $("#password").value
  });
  if (error) toast("Грешен имейл или парола", true);
};

$("#password").addEventListener("keydown", e => { if (e.key === "Enter") $("#loginBtn").click(); });
$("#logoutBtn").onclick = () => sb.auth.signOut();

sb.auth.onAuthStateChange((_event, session) => render(session));
sb.auth.getSession().then(({ data }) => render(data.session));
