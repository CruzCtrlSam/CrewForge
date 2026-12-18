"use strict";

// Keep originals in memory for retry. Never put evidence into session storage.
function addReportPhotos(button) {
  const box = document.createElement("fieldset");
  box.style.cssText = "min-width:0;border:1px solid #8395a7;border-radius:12px;padding:12px;margin:12px 0";
  box.innerHTML = `
    <legend>Evidence photos / Fotos de evidencia</legend>
    <small>Optional · Up to 3 JPEG or PNG photos, 8 MiB each<br>
    <span lang="es">Opcional · Hasta 3 fotos JPEG o PNG de 8 MiB cada una</span></small>
    <input type="file" multiple accept="image/jpeg,image/png" hidden>
    <button type="button" class="secondary-action" style="min-height:44px;width:100%;margin-top:10px">Add photos / Agregar fotos</button>
    <div data-previews style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px"></div>
    <div role="status"></div>`;
  button.before(box);
  const input = box.querySelector("input");
  const add = box.querySelector("button");
  const previews = box.querySelector("[data-previews]");
  const message = box.querySelector("[role=status]");
  const photos = [];

  function render(error = "") {
    message.textContent = error || photos.length + " / 3";
    previews.replaceChildren(...photos.map((image, i) => {
      const item = document.createElement("div");
      image.alt = "Photo / Foto " + (i + 1);
      image.style.cssText = "width:100%;height:90px;object-fit:contain";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "secondary-action";
      remove.textContent = "Remove / Quitar";
      remove.style.cssText = "width:100%;min-height:44px;padding:4px;font-size:13px;white-space:normal";
      remove.onclick = () => { photos.splice(i, 1); render(); };
      item.append(image, remove);
      return item;
    }));
  }
  add.onclick = () => input.click();
  input.onchange = async () => {
    const files = Array.from(input.files);
    input.value = "";
    if (files.length + photos.length > 3) {
      return render("Limit 3. Remove a photo first. / Máximo 3. Quite una foto primero.");
    }
    box.disabled = button.disabled = true;
    message.textContent = "Checking photos… / Verificando fotos…";
    try {
      const batch = [];
      for (const file of files) {
        if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 8388608) throw new Error();
        const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
        const signature = file.type === "image/jpeg" ? [255,216,255] : [137,80,78,71,13,10,26,10];
        if (!signature.every((byte, i) => head[i] === byte)) throw new Error();
        const image = new Image();
        image.src = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        await image.decode();
        batch.push(image);
      }
      photos.push(...batch);
      render();
    } catch {
      render("Photos not added. Choose valid JPEG or PNG files up to 8 MiB. / No se agregaron. Elija archivos JPEG o PNG válidos de hasta 8 MiB.");
    } finally {
      box.disabled = button.disabled = false;
    }
  };
  return {
    get count() { return photos.length; },
    payload(source, report) {
      return { p_source: source, p_payload: report, p_photos: photos.map(image => image.src.split(",")[1]) };
    }
  };
}
