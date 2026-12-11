/* Интерактивна карта на магазините.
   Данните (координати) се четат от картите .store-card в index.html. */
(function () {
  var mapEl = document.getElementById("storesMap");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".store-card[data-lat]"));
  if (!mapEl || !cards.length) return;

  if (typeof L === "undefined") {
    mapEl.classList.add("map-failed");
    mapEl.textContent = "Картата не може да се зареди в момента.";
    return;
  }

  var map = L.map(mapEl, {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    tap: false
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(map);

  var markers = [];
  var bounds = L.latLngBounds([]);
  var current = -1;

  function popupFor(card) {
    var box = document.createElement("div");
    var name = document.createElement("strong");
    name.textContent = card.querySelector("h3").textContent;
    var addr = document.createElement("span");
    addr.textContent = card.querySelector(".store-addr").textContent;
    box.append(name, addr);
    return box;
  }

  function setActive(i) {
    current = i;
    cards.forEach(function (c, k) { c.classList.toggle("active", k === i); });
    markers.forEach(function (m, k) {
      var el = m.getElement();
      if (el) el.classList.toggle("active", k === i);
    });
  }

  function select(i, fly) {
    setActive(i);
    var m = markers[i];
    if (fly) map.flyTo(m.getLatLng(), 16, { duration: 0.8 });
    m.openPopup();
    if (fly && window.matchMedia("(max-width: 900px)").matches) {
      mapEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  cards.forEach(function (card, i) {
    var pos = [parseFloat(card.dataset.lat), parseFloat(card.dataset.lng)];
    bounds.extend(pos);

    var icon = L.divIcon({
      className: "store-pin",
      html: "<span><b>" + (i + 1) + "</b></span>",
      iconSize: [34, 34],
      iconAnchor: [17, 41],
      popupAnchor: [0, -38]
    });
    var marker = L.marker(pos, { icon: icon, title: card.querySelector("h3").textContent })
      .addTo(map)
      .bindPopup(popupFor(card));
    marker.on("click", function () { setActive(i); });
    markers.push(marker);

    card.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      select(i, true);
    });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.closest("a")) return;
        e.preventDefault();
        select(i, true);
      }
    });
  });

  function showAll() {
    map.closePopup();
    setActive(-1);
    map.flyToBounds(bounds, { padding: [50, 50], duration: 0.8 });
  }

  map.fitBounds(bounds, { padding: [50, 50] });

  var all = document.getElementById("storesAll");
  if (all) all.addEventListener("click", showAll);

  window.addEventListener("load", function () {
    map.invalidateSize();
    map.fitBounds(bounds, { padding: [50, 50] });
  });
  window.addEventListener("resize", function () { map.invalidateSize(); });
})();
