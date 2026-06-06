const originInput = document.getElementById('origin');
const destinationInput = document.getElementById('destination');
const originSuggestions = document.getElementById('originSuggestions');
const destinationSuggestions = document.getElementById('destinationSuggestions');
const resultBox = document.getElementById('resultBox');
const distanceText = document.getElementById('distanceText');
const routeSummary = document.getElementById('routeSummary');
const mapLink = document.getElementById('mapLink');
const statusMessage = document.getElementById('statusMessage');
const form = document.getElementById('distanceForm');

let debounceTimer = null;

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle('error', isError);
}

function clearSuggestions(listElement) {
  listElement.innerHTML = '';
}

function renderSuggestions(items, listElement, onSelect) {
  clearSuggestions(listElement);

  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'suggestion-item';
    empty.textContent = '검색 결과가 없습니다.';
    listElement.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'suggestion-item';
    li.tabIndex = 0;
    li.innerHTML = `
      <strong>${escapeHtml(item.display_name)}</strong>
      <span class="suggestion-meta">${escapeHtml(item.type || '장소')}</span>
    `;
    li.addEventListener('click', () => onSelect(item));
    li.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(item);
      }
    });
    listElement.appendChild(li);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function searchPlaces(query, listElement, inputElement) {
  if (!query.trim()) {
    clearSuggestions(listElement);
    return;
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'ko',
        },
      }
    );

    if (!response.ok) {
      throw new Error('장소 검색에 실패했습니다.');
    }

    const data = await response.json();
    renderSuggestions(data, listElement, (item) => {
      inputElement.value = item.display_name;
      clearSuggestions(listElement);
      showStatus(`${item.display_name}을(를) 선택했습니다.`, false);
    });
  } catch (error) {
    clearSuggestions(listElement);
    showStatus(error.message, true);
  }
}

function debounceSearch(inputElement, listElement) {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => searchPlaces(inputElement.value, listElement, inputElement), 250);
}

originInput.addEventListener('input', () => debounceSearch(originInput, originSuggestions));
originInput.addEventListener('focus', () => debounceSearch(originInput, originSuggestions));
originInput.addEventListener('blur', () => setTimeout(() => clearSuggestions(originSuggestions), 150));

destinationInput.addEventListener('input', () => debounceSearch(destinationInput, destinationSuggestions));
destinationInput.addEventListener('focus', () => debounceSearch(destinationInput, destinationSuggestions));
destinationInput.addEventListener('blur', () => setTimeout(() => clearSuggestions(destinationSuggestions), 150));

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

async function geocodePlace(query) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}&addressdetails=1`,
    {
      headers: {
        'Accept-Language': 'ko',
      },
    }
  );

  if (!response.ok) {
    throw new Error('지오코딩 요청이 실패했습니다.');
  }

  const data = await response.json();
  if (!data.length) {
    throw new Error(`"${query}"에 해당하는 장소를 찾을 수 없습니다.`);
  }

  return data[0];
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const origin = originInput.value.trim();
  const destination = destinationInput.value.trim();

  if (!origin || !destination) {
    showStatus('출발지와 도착지를 모두 입력해 주세요.', true);
    return;
  }

  try {
    showStatus('장소를 조회하고 있습니다…');
    const startPlace = await geocodePlace(origin);
    const endPlace = await geocodePlace(destination);

    const distanceKm = calculateDistance(
      Number(startPlace.lat),
      Number(startPlace.lon),
      Number(endPlace.lat),
      Number(endPlace.lon)
    );

    const roundedDistance = distanceKm.toFixed(2);
    distanceText.textContent = `${roundedDistance} km`;
    routeSummary.textContent = `${startPlace.display_name} → ${endPlace.display_name}`;

    const routeUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${startPlace.lat},${startPlace.lon};${endPlace.lat},${endPlace.lon}`;
    mapLink.href = routeUrl;
    mapLink.textContent = '지도에서 보기';
    resultBox.classList.remove('hidden');
    showStatus('거리 계산이 완료되었습니다.', false);
  } catch (error) {
    resultBox.classList.add('hidden');
    showStatus(error.message, true);
  }
});
