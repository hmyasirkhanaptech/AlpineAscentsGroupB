// Alpine Ascents - shared JavaScript for all separate pages
function $(id) { return document.getElementById(id); }

// Reading progress and back-to-top
window.addEventListener('scroll', function () {
  const bar = $('readingProgress');
  if (bar) {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (total > 0 ? (window.scrollY / total) * 100 : 0) + '%';
  }
  const topButton = $('backToTop');
  if (topButton) topButton.classList.toggle('visible', window.scrollY > 600);
});
if ($('backToTop')) $('backToTop').addEventListener('click', function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Visitor counter
let visits = Number(localStorage.getItem('visits')) || 0;
if (!sessionStorage.getItem('alpine_session_counted')) {
  visits += 1;
  localStorage.setItem('visits', visits);
  sessionStorage.setItem('alpine_session_counted', 'true');
}
if ($('visitorCount')) $('visitorCount').textContent = visits;

// Optional live date labels
function showTime() {
  const now = new Date().toLocaleString();
  ['dateTime', 'dateTimeCopy'].forEach(function (id) {
    if ($(id)) $(id).textContent = now;
  });
}
showTime();
setInterval(showTime, 1000);

// Optional geolocation control
if ($('getLocation')) $('getLocation').addEventListener('click', function () {
  const status = $('locationStatus');
  if (!navigator.geolocation) {
    if (status) status.textContent = 'Location is not available in this browser.';
    return;
  }
  navigator.geolocation.getCurrentPosition(function (pos) {
    if (status) status.textContent = 'Location: ' + pos.coords.latitude.toFixed(2) + ', ' + pos.coords.longitude.toFixed(2);
  }, function () {
    if (status) status.textContent = 'Location: permission denied';
  });
});

// Interactive map (Expeditions page only)
if (window.L && $('adventureMap')) {
  const map = L.map('adventureMap').setView([30, 70], 3);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
  let chosen = null, marker = null, line = null;
  let points = JSON.parse(localStorage.getItem('points')) || [];

  function choose(lat, lng, name) {
    chosen = { lat: lat, lng: lng, name: name };
    if (marker) map.removeLayer(marker);
    marker = L.marker([lat, lng]).addTo(map);
    $('mapStatus').textContent = name;
  }
  map.on('click', function (e) {
    choose(e.latlng.lat, e.latlng.lng, e.latlng.lat.toFixed(3) + ', ' + e.latlng.lng.toFixed(3));
  });
  if ($('searchPlace')) $('searchPlace').addEventListener('click', function () {
    const query = $('placeSearch').value.trim();
    if (!query) { $('mapStatus').textContent = 'Enter a place to search.'; return; }
    fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(query))
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data.length) $('mapStatus').textContent = 'Place not found.';
        else {
          map.setView([data[0].lat, data[0].lon], 10);
          choose(Number(data[0].lat), Number(data[0].lon), data[0].display_name);
        }
      }).catch(function () { $('mapStatus').textContent = 'Search is unavailable. Please try again.'; });
  });
  if ($('locateMe')) $('locateMe').addEventListener('click', function () {
    if (!navigator.geolocation) { $('mapStatus').textContent = 'Location is not available.'; return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      map.setView([pos.coords.latitude, pos.coords.longitude], 11);
      choose(pos.coords.latitude, pos.coords.longitude, 'My location');
    }, function () { $('mapStatus').textContent = 'Location permission denied.'; });
  });
  function showPoints() {
    $('savedPoints').innerHTML = '';
    points.forEach(function (p) {
      const span = document.createElement('span');
      span.className = 'saved-point';
      span.textContent = p.name.split(',')[0];
      $('savedPoints').appendChild(span);
    });
  }
  if ($('saveMapPoint')) $('saveMapPoint').addEventListener('click', function () {
    if (!chosen) { $('mapStatus').textContent = 'Choose a place first.'; return; }
    points.push(chosen);
    localStorage.setItem('points', JSON.stringify(points));
    showPoints();
    if (points.length >= 2) {
      const last = points[points.length - 1], before = points[points.length - 2];
      if (line) map.removeLayer(line);
      line = L.polyline([[before.lat, before.lng], [last.lat, last.lng]]).addTo(map);
    }
  });
  if ($('clearRoute')) $('clearRoute').addEventListener('click', function () {
    if (line) map.removeLayer(line);
    points = [];
    localStorage.removeItem('points');
    showPoints();
    $('mapStatus').textContent = 'Cleared.';
  });
  showPoints();
}

// Adventure planner (Planner page only)
const plannerFields = ['tripName', 'tripDate', 'groupSize', 'experience', 'tripStyle', 'tripDestination', 'tripNotes', 'tripBudget'];
if ($('adventureForm')) {
  const oldPlan = JSON.parse(localStorage.getItem('plan')) || {};
  plannerFields.forEach(function (id) { if ($(id) && oldPlan[id]) $(id).value = oldPlan[id]; });
  function savePlan() {
    const plan = {};
    plannerFields.forEach(function (id) { plan[id] = $(id) ? $(id).value : ''; });
    localStorage.setItem('plan', JSON.stringify(plan));
  }
  $('adventureForm').addEventListener('input', savePlan);
  $('adventureForm').addEventListener('submit', function (e) {
    e.preventDefault();
    savePlan();
    $('planStatus').textContent = 'Plan saved!';
  });
  if ($('clearPlan')) $('clearPlan').addEventListener('click', function () {
    $('adventureForm').reset();
    localStorage.removeItem('plan');
    $('planStatus').textContent = 'Draft cleared.';
  });
}

// Gallery lightbox (Gallery page only)
const galleryModal = $('galleryLightbox');
if (galleryModal) {
  const modalImage = $('lightboxImage'), modalCaption = $('lightboxCaption');
  const galleryTiles = Array.from(document.querySelectorAll('.gallery-item'));
  const galleryImages = galleryTiles.map(tile => tile.querySelector('img')).filter(Boolean);
  let galleryIndex = 0, lastGalleryFocus = null;
  function showGalleryImage(index) {
    if (!galleryImages.length) return;
    galleryIndex = (index + galleryImages.length) % galleryImages.length;
    const img = galleryImages[galleryIndex];
    modalImage.src = img.currentSrc || img.src;
    modalImage.alt = img.alt || 'Mountain gallery photo';
    modalCaption.textContent = (img.alt || 'Mountain photo') + ' — ' + (galleryIndex + 1) + ' of ' + galleryImages.length;
    galleryModal.classList.add('active');
    document.body.classList.add('gallery-open');
    $('galleryClose').focus();
  }
  function closeGallery() {
    galleryModal.classList.remove('active');
    document.body.classList.remove('gallery-open');
    modalImage.src = '';
    if (lastGalleryFocus) lastGalleryFocus.focus();
  }
  galleryTiles.forEach(function (tile, index) {
    const img = tile.querySelector('img');
    if (!img) return;
    tile.setAttribute('role', 'button');
    tile.setAttribute('tabindex', '0');
    tile.setAttribute('aria-haspopup', 'dialog');
    tile.addEventListener('click', function (event) {
      event.preventDefault(); lastGalleryFocus = tile; showGalleryImage(index);
    });
    tile.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); lastGalleryFocus = tile; showGalleryImage(index);
      }
    });
  });
  $('galleryClose').addEventListener('click', closeGallery);
  $('galleryPrev').addEventListener('click', function () { showGalleryImage(galleryIndex - 1); });
  $('galleryNext').addEventListener('click', function () { showGalleryImage(galleryIndex + 1); });
  galleryModal.addEventListener('click', function (event) { if (event.target === galleryModal) closeGallery(); });
  document.addEventListener('keydown', function (event) {
    if (!galleryModal.classList.contains('active')) return;
    if (event.key === 'Escape') closeGallery();
    if (event.key === 'ArrowLeft') showGalleryImage(galleryIndex - 1);
    if (event.key === 'ArrowRight') showGalleryImage(galleryIndex + 1);
  });
}

// Universal card detail popup: useful, topic-specific field-guide details.
(function setupCardInteractions() {
  const modal = $('cardDetailModal');
  if (!modal) return;
  const titleEl = $('cardDetailTitle');
  const textEl = $('cardDetailText');
  const backBtn = $('cardDetailClose');
  let lastCard = null;

  // Additional guidance is selected from the card's actual topic and original copy.
  const topicGuides = [
    { keys: ['altitude', 'acclimat'], heading: 'Altitude and acclimatization',
      points: [
        'Plan gradual gains in sleeping elevation and include rest or acclimatization days where the route and local expert advice recommend them.',
        'Watch for headache, nausea, unusual fatigue, dizziness, or worsening symptoms. Do not ascend with suspected altitude illness; seek qualified medical or rescue advice.',
        'Keep the group together and make health decisions early. Fitness does not guarantee protection from altitude illness.'
      ]},
    { keys: ['weather', 'visibility', 'storm'], heading: 'Weather and changing conditions',
      points: [
        'Check official forecasts and recent local mountain reports before departure, then reassess during the outing. Conditions can differ sharply with elevation and exposure.',
        'Pay attention to wind, temperature, precipitation, cloud, visibility, and the timing of storms. Identify sheltered alternatives and a safe retreat before committing.',
        'Set clear conditions for delaying, changing route, or turning around. Never treat a forecast as a guarantee.'
      ]},
    { keys: ['rockfall', 'avalanche', 'crevasse', 'hazard', 'river crossing'], heading: 'Recognising terrain hazards',
      points: [
        'Learn the hazards specific to the route and season from qualified instructors and local professionals. A photograph or general guide cannot establish current terrain safety.',
        'Observe slope angle, overhead terrain, runout zones, snow conditions, water levels, and signs of instability. Avoid entering technical or avalanche terrain without appropriate training and equipment.',
        'Agree on spacing, regrouping points, and retreat options. If conditions or team ability are uncertain, choose easier terrain.'
      ]},
    { keys: ['equipment', 'clothing', 'gear', 'essentials'], heading: 'Equipment selection and checks',
      points: [
        'Match clothing, footwear, navigation, lighting, food, water, first aid, and emergency communication to the route, season, expected duration, and local conditions.',
        'Inspect equipment before the trip and make sure every team member knows how to fit, use, and check it. Technical equipment should be taught and assessed by a qualified instructor.',
        'Carry essential items where they can be reached quickly, protect them from weather, and have a backup for critical navigation or communication needs.'
      ]},
    { keys: ['route', 'navigation', 'terrain', 'map'], heading: 'Route research and navigation',
      points: [
        'Study a current map and reliable route description. Note distance, elevation gain and loss, terrain, junctions, estimated timings, access restrictions, and escape options.',
        'Identify landmarks and decision points before setting out. Carry suitable navigation tools and know how to use them without relying on mobile coverage.',
        'Recheck the route when visibility, conditions, or progress differ from the plan. Turn back or use a known safe alternative if navigation becomes uncertain.'
      ]},
    { keys: ['communication', 'group', 'team', 'pacing'], heading: 'Teamwork and group decisions',
      points: [
        'Agree on the pace, roles, meeting points, check-ins, and how the group will make decisions. Plan around the needs and experience of the least experienced member.',
        'Make it normal for anyone to raise a concern or ask to stop. Check energy, hydration, warmth, confidence, and comfort throughout the day.',
        'If the group separates, loses contact, or falls behind schedule, use the agreed communication and regrouping plan rather than improvising under pressure.'
      ]},
    { keys: ['expedition', 'permit', 'logistics', 'prepare', 'research', 'adapt'], heading: 'Expedition planning',
      points: [
        'Confirm the objective, season, route, permits, local regulations, transport, accommodation, guide arrangements, insurance, and cancellation terms using current official or local sources.',
        'Build a realistic schedule with time for travel, rest, weather delays, acclimatization, and changes to access. Remote logistics can be disrupted with little notice.',
        'Check the experience and emergency arrangements of any operator or guide. Agree on responsibilities, contingency plans, communication, and the conditions that mean postponing or changing the objective.'
      ]},
    { keys: ['rock climbing', 'ice climbing', 'alpine climbing', 'bouldering', 'trekking', 'climbing'], heading: 'Developing climbing skills safely',
      points: [
        'Choose a learning environment that matches your experience. Start with qualified instruction and controlled practice before attempting unfamiliar or exposed terrain.',
        'Build movement, balance, route-reading, equipment familiarity, and partner communication progressively. The skills and protection systems differ between rock, ice, snow, and mixed routes.',
        'Check route conditions and access rules on the day. Do not copy techniques from a description without supervised practice and an understanding of their limitations.'
      ]},
    { keys: ['shelter', 'camp', 'campsite'], heading: 'Shelter and campsite awareness',
      points: [
        'Use established campsites where possible and follow local rules. Avoid exposed ridges, drainage channels, unstable slopes, rockfall zones, and other known hazards.',
        'Choose shelter appropriate to expected wind, precipitation, temperature, and ground conditions. Secure it properly and keep essential equipment protected.',
        'Minimise environmental impact: manage waste and water carefully, avoid disturbing wildlife, and leave fragile vegetation and cultural places undisturbed.'
      ]},
    { keys: ['first aid', 'emergency', 'rescue'], heading: 'Emergency readiness',
      points: [
        'Before departure, identify local emergency numbers, the relevant rescue organisation, and available communication methods. Share the route and expected return time with a trusted contact.',
        'Carry a suitable first-aid kit and learn its limits through recognised training. Know what information responders may need, including location, group size, injuries, and conditions.',
        'Contact professional emergency services when needed and follow their instructions. Do not create additional casualties by attempting actions beyond your training.'
      ]},
    { keys: ['history', 'milestone', 'technology', 'community', 'livelihood'], heading: 'Understanding mountaineering context',
      points: [
        'Mountaineering has developed through the knowledge of mountain communities, scientific exploration, changing equipment, and the experience of generations of climbers.',
        'Historic milestones are only one part of the story. Local route knowledge, guiding traditions, access, culture, and environmental stewardship remain central to responsible travel.',
        'When researching a mountain or expedition, compare historical accounts with current local information. Conditions, access arrangements, and accepted practices change over time.'
      ]},
    { keys: ['photograph', 'footprint', 'respect', 'environment', 'leave a light'], heading: 'Respectful mountain travel',
      points: [
        'Mountain landscapes are living environments and home to local communities. Follow access rules, ask permission before photographing people, and respect cultural or religious places.',
        'Stay on durable surfaces or established trails, carry out waste, avoid disturbing wildlife, and do not damage fragile plants or habitats for a photograph.',
        'Choose responsible local services and listen to local guidance. Consider how your visit affects residents, workers, wildlife, and future visitors.'
      ]}
  ];

  function makeSection(label, items) {
    const section = document.createElement('section');
    section.className = 'card-detail-section';
    const heading = document.createElement('h3');
    heading.textContent = label;
    section.appendChild(heading);
    const list = document.createElement('ul');
    items.forEach(function (item) {
      const li = document.createElement('li');
      li.textContent = item;
      list.appendChild(li);
    });
    section.appendChild(list);
    return section;
  }

  function openCard(card) {
    const heading = card.querySelector('h3, h2, h4, strong');
    if (!heading) return;
    const paragraphs = Array.from(card.querySelectorAll('p'))
      .map(p => p.textContent.trim()).filter(Boolean);
    // Empty metric tiles and decorative features should never open a blank popup.
    if (!paragraphs.length) return;

    lastCard = card;
    titleEl.textContent = heading.textContent.trim();
    textEl.replaceChildren();
    const intro = document.createElement('p');
    intro.className = 'card-detail-intro';
    intro.textContent = paragraphs.join(' ');
    textEl.appendChild(intro);

    const searchable = (heading.textContent + ' ' + paragraphs.join(' ')).toLowerCase();
    const guide = topicGuides.find(item => item.keys.some(key => searchable.includes(key)));
    if (guide) textEl.appendChild(makeSection(guide.heading, guide.points));
    textEl.appendChild(makeSection('Before you act', [
      'Use current local information and advice from qualified professionals for the specific mountain, route, season, and group.',
      'Reassess conditions as the day develops. If the plan no longer fits the conditions or the team, pause, change the objective, or turn back.'
    ]));

    modal.classList.add('open');
    document.body.classList.add('card-modal-open');
    backBtn.focus();
  }

  function closeCard() {
    modal.classList.remove('open');
    document.body.classList.remove('card-modal-open');
    if (lastCard) lastCard.focus();
  }

  const cardSelector = [
    '.info-card', '.safety-card', '.story-card', '.detail-card', '.resource-card',
    '.explore-card', '.check-item', '.process-grid > div', '.planner-guide-grid article'
  ].join(',');

  document.querySelectorAll(cardSelector).forEach(function (card) {
    if (!card.querySelector('h3, h2, h4, strong') || !card.querySelector('p')) return;
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-haspopup', 'dialog');
    if (!card.matches('a')) card.setAttribute('role', 'button');
    card.addEventListener('click', function (event) {
      if (event.target.closest('button')) return;
      if (card.matches('a')) event.preventDefault();
      else if (event.target.closest('a') && !card.matches('a')) return;
      openCard(card);
    });
    card.addEventListener('keydown', function (event) {
      if (event.target.closest('a') && event.target !== card && !card.matches('a')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openCard(card);
      }
    });
  });
  backBtn.addEventListener('click', closeCard);
  modal.addEventListener('click', function (event) { if (event.target === modal) closeCard(); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && modal.classList.contains('open')) closeCard();
  });
})();

// Subtle scroll reveal for newly expanded content.
(function setupScrollReveal() {
  const revealTargets = document.querySelectorAll(
    '.detail-card, .explore-card, .check-item, .process-grid > div, .planner-guide-grid article, .record, .resource-card'
  );
  if (!revealTargets.length || !('IntersectionObserver' in window)) return;
  document.body.classList.add('reveal-ready');
  revealTargets.forEach(function (item) { item.classList.add('reveal-on-scroll'); });
  const observer = new IntersectionObserver(function (entries, obs) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealTargets.forEach(function (item) { observer.observe(item); });
})();
