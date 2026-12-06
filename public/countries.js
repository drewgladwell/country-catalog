const map = document.querySelector('#country-map');
const mapTitle = document.querySelector('#map-title');
const mapFrame = map.querySelector('iframe');
const mapLink = document.querySelector('#map-link');

for (const button of document.querySelectorAll('[data-map]')) {
    button.addEventListener('click', () => {
        const country = button.dataset.map;
        const query = encodeURIComponent(country);
        mapTitle.textContent = `Map of ${country}`;
        mapFrame.title = mapTitle.textContent;
        mapFrame.src = `https://maps.google.com/maps?q=${query}&output=embed`;
        mapLink.href = `https://www.google.com/maps/search/?api=1&query=${query}`;
        map.hidden = false;
        mapTitle.focus();
    });
}

for (const form of document.querySelectorAll('[data-delete]')) {
    form.addEventListener('submit', event => {
        if (!window.confirm(`Delete ${form.dataset.delete}?`)) event.preventDefault();
    });
}
