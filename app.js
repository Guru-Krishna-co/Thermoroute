let currentTemp = 4.2;
let isFaultActive = false;
let isRerouted = false;
let labels = ['10:00', '10:05', '10:10', '10:15', '10:20'];
let tempHistory = [4.0, 4.1, 4.3, 4.2, 4.2];

// Initialize Map (Bengaluru Corridor)
const truckCoords = [12.9716, 77.5946];
const primaryDest = [13.0827, 77.5877];
const emergencyHub = [12.9985, 77.6120];

const map = L.map('map').setView(truckCoords, 12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap'
}).addTo(map);

const truckMarker = L.marker(truckCoords).addTo(map).bindPopup('Truck TRK-409 (Live)').openPopup();
L.marker(primaryDest).addTo(map).bindPopup('Primary Destination: Central Pharma Hub');
L.marker(emergencyHub).addTo(map).bindPopup('Emergency Cold Storage: MedFreeze Hub');

let activeRouteLine = L.polyline([truckCoords, primaryDest], { color: '#38bdf8', weight: 4 }).addTo(map);

// Initialize Chart
const ctx = document.getElementById('tempChart').getContext('2d');
const tempChart = new Chart(ctx, {
  type: 'line',
  data: {
    labels: labels,
    datasets: [{
      label: 'Cargo Temp (°C)',
      data: tempHistory,
      borderColor: '#38bdf8',
      backgroundColor: 'rgba(56, 189, 248, 0.15)',
      tension: 0.3,
      fill: true
    }]
  },
  options: {
    responsive: true,
    scales: {
      y: { min: 0, max: 18 }
    }
  }
});

// Predictive Decay & Telemetry Loop
setInterval(() => {
  if (isFaultActive && !isRerouted) {
    currentTemp = +(currentTemp + 0.9).toFixed(1);
  } else if (isRerouted && currentTemp > 4.5) {
    currentTemp = +(currentTemp - 0.6).toFixed(1);
  } else {
    currentTemp = +(4.1 + Math.random() * 0.4).toFixed(1);
  }

  // Calculate remaining shelf life (exponential decay approximation)
  const shelfLife = Math.max(0.5, +(48 * Math.exp(-0.18 * Math.max(0, currentTemp - 4))).toFixed(1));

  // Update UI
  document.getElementById('tempValue').textContent = `${currentTemp}°C`;
  document.getElementById('shelfLife').textContent = `${shelfLife} hrs`;

  const statusBadge = document.getElementById('statusBadge');
  const alertBox = document.getElementById('alertBox');

  if (currentTemp > 8.0) {
    statusBadge.textContent = 'CRITICAL BREACH';
    statusBadge.className = 'badge-warn';
    if (!isRerouted) alertBox.classList.remove('hidden');
  } else {
    statusBadge.textContent = 'OPTIMAL';
    statusBadge.className = 'badge-ok';
    alertBox.classList.add('hidden');
  }

  // Update Chart
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  labels.push(now);
  tempHistory.push(currentTemp);
  if (labels.length > 8) {
    labels.shift();
    tempHistory.shift();
  }
  tempChart.update();
}, 2000);

// Button Actions
document.getElementById('simulateFaultBtn').addEventListener('click', () => {
  isFaultActive = true;
  isRerouted = false;
});

document.getElementById('rerouteBtn').addEventListener('click', () => {
  isRerouted = true;
  document.getElementById('alertBox').classList.add('hidden');
  document.getElementById('routeStatus').textContent = 'Rerouted (Emergency)';
  document.getElementById('destinationText').textContent = 'New Dest: MedFreeze Hub (12 min away)';
  
  map.removeLayer(activeRouteLine);
  activeRouteLine = L.polyline([truckCoords, emergencyHub], { color: '#f59e0b', weight: 5, dashArray: '8, 8' }).addTo(map);
});

document.getElementById('resetBtn').addEventListener('click', () => {
  isFaultActive = false;
  isRerouted = false;
  currentTemp = 4.2;
  document.getElementById('routeStatus').textContent = 'On Primary Route';
  document.getElementById('destinationText').textContent = 'Dest: Central Pharma Hub';
  map.removeLayer(activeRouteLine);
  activeRouteLine = L.polyline([truckCoords, primaryDest], { color: '#38bdf8', weight: 4 }).addTo(map);
});
