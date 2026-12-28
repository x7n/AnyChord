export function listenButton(v, id) {
  return (
    `<button class="hear" aria-describedby="${id}" data-sound="` +
    v.f.join(",") +
    '" aria-pressed="false">▶ 试听</button>'
  );
}
