/* Map controls built on the Leaflet layers exported by qgis2web. */
(() => {
    const mapElement = map.getContainer();
    const desktop = window.matchMedia('(min-width: 720px)');
    const markers = L.markerClusterGroup({
        maxClusterRadius: 44,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        spiderfyOnMaxZoom: true,
        iconCreateFunction(cluster) {
            const count = cluster.getChildCount();
            return L.divIcon({
                className: 'settlement-cluster',
                iconSize: [32, 32],
                html: `<span title="${count} điểm dân cư">${count}</span>`
            });
        }
    });
    markers.addLayer(layer_Diem_dan_cu_SpatialJoin_5).addTo(map);

    const layers = [
        { id: 'boundary', name: 'Ranh giới hành chính', layer: layer_Ranh_gioi_hanh_chinh_0, image: 'Ranh_gioi_hanh_chinh_0' },
        { id: 'residential', name: 'Vùng dân cư', layer: layer_Vung_dan_cu_1, image: 'Vung_dan_cu_1' },
        { id: 'water', name: 'Ao hồ', layer: layer_Ao_Ho_2, image: 'Ao_Ho_2' },
        { id: 'rivers', name: 'Sông chính', layer: layer_Song_Chinh_3, image: 'Song_Chinh_3' },
        { id: 'roads', name: 'Đường giao thông', layer: layer_Duong_GiaoThong_4, image: 'Duong_GiaoThong_4_motorway0' },
        { id: 'settlements', name: 'Điểm dân cư', layer: markers, image: 'Diem_dan_cu_SpatialJoin_5_city0' }
    ];
    const legendGroups = [
        {
            title: 'Đường giao thông', prefix: 'Duong_GiaoThong_4_', items: [
                ['motorway0', 'Cao tốc'], ['motorwaylink1', 'Nhánh cao tốc'],
                ['primary2', 'Đường chính'], ['primarylink3', 'Nhánh đường chính'],
                ['secondary4', 'Đường cấp 2'], ['secondarylink5', 'Nhánh đường cấp 2'],
                ['tertiary6', 'Đường cấp 3'], ['tertiarylink7', 'Nhánh đường cấp 3'],
                ['trunk8', 'Trục chính'], ['trunklink9', 'Nhánh trục chính'], ['10', 'Đường khác']
            ]
        },
        {
            title: 'Điểm dân cư', prefix: 'Diem_dan_cu_SpatialJoin_5_', items: [
                ['city0', 'Thành phố'], ['hamlet1', 'Thôn / xóm'],
                ['neighbourhood2', 'Khu dân cư'], ['quarter3', 'Khu phố'],
                ['suburb4', 'Vùng ven'], ['town5', 'Thị trấn'],
                ['village6', 'Làng'], ['7', 'Điểm khác']
            ]
        }
    ];
    const settlementTypeNames = {
        city: 'Thành phố', hamlet: 'Thôn / xóm', neighbourhood: 'Khu dân cư',
        quarter: 'Khu phố', suburb: 'Vùng ven', town: 'Thị trấn', village: 'Làng'
    };
    const settlementFeatures = [];
    layer_Diem_dan_cu_SpatialJoin_5.eachLayer((feature) => settlementFeatures.push(feature));
    const searchTargets = settlementFeatures.map((feature) => ({
        feature,
        kind: 'settlement',
        name: feature.feature.properties.name || 'Điểm dân cư',
        place: feature.feature.properties.place,
        searchText: [feature.feature.properties.name, feature.feature.properties.hc_name].filter(Boolean).join(' ')
    }));
    layer_Ranh_gioi_hanh_chinh_0.eachLayer((feature) => {
        const name = feature.feature.properties.name;
        if (name) searchTargets.push({ feature, kind: 'boundary', name, searchText: name });
    });
    const adminUnits = [...new Set(settlementFeatures
        .map((feature) => feature.feature.properties.hc_name)
        .filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));

    function normalizeSearch(value) {
        return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
    }

    let labelFrame;
    const osmCredit = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
    const baseMaps = {
        none: null,
        streets: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 20, maxNativeZoom: 19, attribution: osmCredit
        }),
        satellite: L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 20, maxNativeZoom: 19,
            attribution: '<a href="https://goto.arcgisonline.com/maps/World_Imagery">Esri</a>, Vantor, Earthstar Geographics, GIS User Community'
        })
    };
    map.attributionControl.addAttribution(osmCredit);

    const localFile = window.location.protocol === 'file:';
    let currentBase = baseMaps.none;
    const translucentLayers = [[layer_Ranh_gioi_hanh_chinh_0, 0.14], [layer_Vung_dan_cu_1, 0.52]];
    translucentLayers.forEach(([layer, opacity]) => {
        const originalStyle = layer.options.style;
        layer.options.style = (feature) => {
            const style = originalStyle(feature);
            if (currentBase) style.fillOpacity = opacity;
            return style;
        };
    });

    function fitProjectBounds() {
        map.closePopup();
        map.fitBounds(bounds_group.getBounds(), {
            paddingTopLeft: [52, 24],
            paddingBottomRight: [desktop.matches ? 304 : 24, 62],
            animate: false
        });
    }

    const sharedView = L.Hash.parseHash(window.location.hash);
    if (sharedView) {
        map.setView(sharedView.center, sharedView.zoom);
    } else {
        fitProjectBounds();
    }
    new L.Hash(map);

    function addControl(position, createContent) {
        const control = L.control({ position });
        control.onAdd = createContent;
        return control.addTo(map);
    }

    function legendImage(name) {
        return `<img src="legend/${name}.png" alt="" width="16" height="16">`;
    }

    function legendGroup({ title, prefix, items }) {
        return `<h3>${title}</h3><ul>${items.map(([image, name]) =>
            `<li>${legendImage(prefix + image)}${name}</li>`).join('')}</ul>`;
    }

    addControl('topright', () => {
        const panel = L.DomUtil.create('details', 'map-panel');
        panel.open = desktop.matches;
        panel.innerHTML = `
            <summary>Lớp bản đồ</summary>
            <div class="map-panel-content">
                <section class="place-tools" aria-label="Tìm kiếm và lọc điểm dân cư">
                    <label for="place-search">Tìm kiếm địa danh</label>
                    <input id="place-search" type="search" autocomplete="off" placeholder="Nhập tên địa danh">
                    <div class="place-search-results" role="listbox" aria-label="Kết quả tìm kiếm" hidden></div>
                    <div class="place-filters">
                        <label>Đơn vị hành chính<select class="admin-filter"><option value="">Tất cả đơn vị</option></select></label>
                        <label>Loại điểm<select class="type-filter"><option value="">Tất cả loại</option>
                            ${Object.entries(settlementTypeNames).map(([type, name]) => `<option value="${type}">${name}</option>`).join('')}
                        </select></label>
                    </div>
                    <p class="settlement-count" role="status" aria-live="polite"></p>
                </section>
                <fieldset class="layer-options">
                    <legend class="visually-hidden">Lớp dữ liệu</legend>
                    ${layers.map(({ id, name, image }) => `
                        <label><input type="checkbox" value="${id}" checked>${legendImage(image)}<span>${name}</span></label>`).join('')}
                </fieldset>
                <details class="map-legend">
                    <summary>Chú giải</summary>
                    <ul>${layers.slice(0, 4).map(({ image, name }) => `<li>${legendImage(image)}${name}</li>`).join('')}</ul>
                    ${legendGroups.map(legendGroup).join('')}
                    <p class="legend-cluster"><span aria-hidden="true">12</span> Số điểm dân cư trong cụm</p>
                </details>
                <fieldset class="basemap-options">
                    <legend>Bản đồ nền</legend>
                    <div class="basemap-choices">
                        <label><input type="radio" name="basemap" value="none" checked><span>Trống</span></label>
                        <label><input type="radio" name="basemap" value="streets" ${localFile ? 'disabled aria-describedby="file-basemap-note"' : ''}><span>Đường phố</span></label>
                        <label><input type="radio" name="basemap" value="satellite"><span>Vệ tinh</span></label>
                    </div>
                    ${localFile ? '<p id="file-basemap-note">Mở trang qua máy chủ web để dùng nền đường phố.</p>' : ''}
                    <p class="basemap-status" role="status" hidden></p>
                </fieldset>
            </div>`;

        L.DomEvent.disableClickPropagation(panel);
        L.DomEvent.disableScrollPropagation(panel);
        const searchInput = panel.querySelector('#place-search');
        const results = panel.querySelector('.place-search-results');
        const adminFilter = panel.querySelector('.admin-filter');
        const typeFilter = panel.querySelector('.type-filter');
        const count = panel.querySelector('.settlement-count');
        adminUnits.forEach((unit) => adminFilter.add(new Option(unit, unit)));

        function updateSettlementFilter() {
            const selectedAdmin = adminFilter.value;
            const selectedType = typeFilter.value;
            const visibleFeatures = settlementFeatures.filter((feature) => {
                const properties = feature.feature.properties;
                return (!selectedAdmin || properties.hc_name === selectedAdmin)
                    && (!selectedType || properties.place === selectedType);
            });
            markers.clearLayers();
            markers.addLayers(visibleFeatures);
            count.textContent = `${visibleFeatures.length} / ${settlementFeatures.length} điểm dân cư`;
            scheduleLabels();
        }

        function focusSearchTarget(target) {
            results.hidden = true;
            if (target.kind === 'settlement') {
                adminFilter.value = '';
                typeFilter.value = '';
                updateSettlementFilter();
                if (!map.hasLayer(markers)) markers.addTo(map);
                markers.zoomToShowLayer(target.feature, () => {
                    const targetZoom = Math.max(map.getZoom(), settlementZooms[target.place] ?? 16);
                    map.setView(target.feature.getLatLng(), Math.min(targetZoom, 20));
                    target.feature.openPopup();
                });
                return;
            }
            if (!map.hasLayer(layer_Ranh_gioi_hanh_chinh_0)) layer_Ranh_gioi_hanh_chinh_0.addTo(map);
            map.fitBounds(target.feature.getBounds(), { maxZoom: 14, animate: false });
            target.feature.openPopup(target.feature.getBounds().getCenter());
        }

        function renderSearchResults() {
            const query = normalizeSearch(searchInput.value);
            results.replaceChildren();
            if (!query) {
                results.hidden = true;
                return;
            }
            const matches = searchTargets
                .filter((target) => normalizeSearch(target.searchText).includes(query))
                .sort((a, b) => {
                    const aStarts = normalizeSearch(a.name).startsWith(query);
                    const bStarts = normalizeSearch(b.name).startsWith(query);
                    return Number(bStarts) - Number(aStarts) || a.name.localeCompare(b.name, 'vi');
                })
                .slice(0, 8);
            results.hidden = false;
            if (!matches.length) {
                const empty = document.createElement('p');
                empty.className = 'search-empty';
                empty.textContent = 'Không tìm thấy địa danh phù hợp';
                results.append(empty);
                return;
            }
            matches.forEach((target) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('role', 'option');
                const typeName = target.kind === 'settlement'
                    ? settlementTypeNames[target.place] || 'Điểm dân cư'
                    : 'Đơn vị hành chính';
                button.textContent = `${target.name} · ${typeName}`;
                button.addEventListener('click', () => focusSearchTarget(target));
                results.append(button);
            });
        }

        searchInput.addEventListener('input', renderSearchResults);
        searchInput.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') results.hidden = true;
        });
        adminFilter.addEventListener('change', updateSettlementFilter);
        typeFilter.addEventListener('change', updateSettlementFilter);
        updateSettlementFilter();

        const inputs = panel.querySelectorAll('.layer-options input');
        layers.forEach(({ layer }, index) => {
            const input = inputs[index];
            input.addEventListener('change', () => {
                if (input.checked) layer.addTo(map);
                else map.removeLayer(layer);
            });
            layer.on('add remove', () => { input.checked = map.hasLayer(layer); });
        });

        const status = panel.querySelector('.basemap-status');
        panel.querySelector('.basemap-choices').addEventListener('change', (event) => {
            const nextBase = baseMaps[event.target.value];
            if (currentBase) map.removeLayer(currentBase);
            currentBase = nextBase;
            status.hidden = true;
            if (currentBase) currentBase.addTo(map);
            translucentLayers.forEach(([layer]) => layer.resetStyle());
        });

        Object.values(baseMaps).filter(Boolean).forEach((layer) => {
            let loaded = false;
            let failed = false;
            layer.on('loading', () => { loaded = false; failed = false; });
            layer.on('tileload', () => { loaded = true; });
            layer.on('tileerror', () => { failed = true; });
            layer.on('load', () => {
                if (layer !== currentBase) return;
                status.hidden = loaded || !failed;
                status.textContent = 'Không tải được bản đồ nền. Bạn có thể chọn nền trống.';
            });
        });
        return panel;
    });

    addControl('topleft', () => {
        const control = L.DomUtil.create('div', 'map-reset');
        const button = L.DomUtil.create('button', '', control);
        button.type = 'button';
        button.innerHTML = '<span class="map-reset-icon" aria-hidden="true">↶</span><span class="map-reset-text">Về toàn vùng</span>';
        button.title = 'Quay về khung nhìn ban đầu';
        button.addEventListener('click', fitProjectBounds);
        L.DomEvent.disableClickPropagation(control);
        return control;
    });

    L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 110 }).addTo(map);
    addControl('bottomleft', () => {
        const coordinates = L.DomUtil.create('div', 'map-coordinates');
        const display = ({ latlng }) => {
            const { lat, lng } = L.latLng(latlng).wrap();
            coordinates.textContent = `Kinh độ ${lng.toFixed(5)}° · Vĩ độ ${lat.toFixed(5)}°`;
        };
        const clear = () => { coordinates.textContent = 'Kinh độ — · Vĩ độ —'; };
        clear();
        map.on('mousemove click', display);
        mapElement.addEventListener('mouseleave', clear);
        return coordinates;
    });

    const settlementZooms = { city: 12, town: 13, suburb: 14, village: 15, hamlet: 15, quarter: 16, neighbourhood: 16 };
    const labelSources = [
        { group: layer_Ranh_gioi_hanh_chinh_0, kind: 'boundary', zoom: 11, priority: 40 },
        { group: layer_Song_Chinh_3, kind: 'river', zoom: 14, priority: 15 },
        { group: layer_Diem_dan_cu_SpatialJoin_5, kind: 'settlement' }
    ];
    const labels = [];
    labelSources.forEach(({ group, kind, zoom, priority }) => {
        group.eachLayer((feature) => {
            const { name, place } = feature.feature.properties;
            if (!name || !name.trim()) return;
            const minZoom = zoom ?? settlementZooms[place] ?? 16;
            const content = L.DomUtil.create('span');
            content.textContent = name;
            const tooltip = L.tooltip({
                className: `map-label map-label-${kind}`,
                direction: kind === 'settlement' ? 'top' : 'center',
                offset: kind === 'settlement' ? [0, -8] : [0, 0],
                opacity: 1
            }).setContent(content);
            labels.push({ feature, tooltip, minZoom, priority: priority ?? 36 - minZoom });
        });
    });
    labels.sort((a, b) => b.priority - a.priority);

    function hideLabels() {
        mapElement.classList.add('map-labels-moving');
    }

    function scheduleLabels() {
        hideLabels();
        if (labelFrame === undefined) labelFrame = requestAnimationFrame(updateLabels);
    }

    function updateLabels() {
        labelFrame = undefined;
        const occupied = rbush();
        const viewport = mapElement.getBoundingClientRect();
        const bounds = map.getBounds();
        const zoom = map.getZoom();
        const visible = [];

        for (const { feature, tooltip, minZoom } of labels) {
            if (zoom >= minZoom && map.hasLayer(feature)) {
                const location = feature.getLatLng ? feature.getLatLng() : feature.getCenter();
                if (bounds.contains(location)) {
                    visible.push(tooltip.setLatLng(location).addTo(map));
                    continue;
                }
            }
            const element = tooltip.getElement();
            if (element) element.style.visibility = 'hidden';
            tooltip.remove();
        }

        mapElement.querySelectorAll('.settlement-cluster').forEach((icon) => {
            const { left, top, right, bottom } = icon.getBoundingClientRect();
            occupied.insert({ minX: left, minY: top, maxX: right, maxY: bottom });
        });

        for (const tooltip of visible) {
            const element = tooltip.getElement();
            const { left, top, right, bottom } = element.getBoundingClientRect();
            const box = { minX: left - 4, minY: top - 3, maxX: right + 4, maxY: bottom + 3 };
            const fits = left >= viewport.left && top >= viewport.top && right <= viewport.right && bottom <= viewport.bottom;
            const show = fits && !occupied.collides(box);
            element.style.visibility = show ? 'visible' : 'hidden';
            if (show) occupied.insert(box);
        }
        mapElement.classList.remove('map-labels-moving');
    }

    map.on('movestart zoomstart', hideLabels);
    map.on('moveend resize', scheduleLabels);
    markers.on('animationend spiderfied unspiderfied', scheduleLabels);
    layers.forEach(({ layer }) => layer.on('add remove', scheduleLabels));
    scheduleLabels();
})();
