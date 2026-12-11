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
    const settlementTypeMeta = {
        city: { name: 'Thành phố', image: 'Diem_dan_cu_SpatialJoin_5_city0', color: '#b91c1c' },
        town: { name: 'Thị trấn', image: 'Diem_dan_cu_SpatialJoin_5_town5', color: '#dc2626' },
        suburb: { name: 'Vùng ven', image: 'Diem_dan_cu_SpatialJoin_5_suburb4', color: '#2563eb' },
        quarter: { name: 'Khu phố', image: 'Diem_dan_cu_SpatialJoin_5_quarter3', color: '#9333ea' },
        neighbourhood: { name: 'Khu dân cư', image: 'Diem_dan_cu_SpatialJoin_5_neighbourhood2', color: '#059669' },
        village: { name: 'Làng', image: 'Diem_dan_cu_SpatialJoin_5_village6', color: '#ea580c' },
        hamlet: { name: 'Thôn / xóm', image: 'Diem_dan_cu_SpatialJoin_5_hamlet1', color: '#d97706' },
        other: { name: 'Điểm khác', image: 'Diem_dan_cu_SpatialJoin_5_7', color: '#954aa2' }
    };
    const settlementTypeNames = Object.fromEntries(
        Object.entries(settlementTypeMeta)
            .filter(([type]) => type !== 'other')
            .map(([type, meta]) => [type, meta.name])
    );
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
    const adminUnitSet = new Set(adminUnits);
    let filterControls = null;
    let stopActiveMeasure = () => {};

    const numberFormats = {
        int: new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }),
        one: new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        two: new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        three: new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    };

    function pointInRing(x, y, ring) {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i];
            const [xj, yj] = ring[j];
            const intersects = ((yi > y) !== (yj > y))
                && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
            if (intersects) inside = !inside;
        }
        return inside;
    }

    function pointInPolygonCoords(x, y, polygonCoords) {
        if (!polygonCoords.length || !pointInRing(x, y, polygonCoords[0])) return false;
        for (let i = 1; i < polygonCoords.length; i++) {
            if (pointInRing(x, y, polygonCoords[i])) return false;
        }
        return true;
    }

    function pointInGeometry(x, y, geometry) {
        if (!geometry || !geometry.coordinates) return false;
        if (geometry.type === 'Polygon') return pointInPolygonCoords(x, y, geometry.coordinates);
        if (geometry.type === 'MultiPolygon') {
            return geometry.coordinates.some((poly) => pointInPolygonCoords(x, y, poly));
        }
        return false;
    }

    const settlementsByAdmin = new Map();
    settlementFeatures.forEach((feature) => {
        const hcName = feature.feature.properties.hc_name;
        if (!hcName) return;
        if (!settlementsByAdmin.has(hcName)) settlementsByAdmin.set(hcName, []);
        settlementsByAdmin.get(hcName).push(feature);
    });

    function computeBoundaryStats(boundaryLayer) {
        const props = boundaryLayer.feature.properties || {};
        const name = props.name || 'Đơn vị hành chính';
        const adminLevel = String(props.admin_level || '');
        let matched = [];
        let method = 'spatial-join';

        if (settlementsByAdmin.has(name)) {
            matched = settlementsByAdmin.get(name);
        } else {
            method = 'geometry';
            const bounds = boundaryLayer.getBounds();
            const geometry = boundaryLayer.feature.geometry;
            matched = settlementFeatures.filter((feature) => {
                const coords = feature.feature.geometry && feature.feature.geometry.coordinates;
                if (!coords || coords.length < 2) return false;
                const [lng, lat] = coords;
                return bounds.contains([lat, lng]) && pointInGeometry(lng, lat, geometry);
            });
        }

        const countsByType = new Map();
        matched.forEach((feature) => {
            const rawPlace = feature.feature.properties.place;
            const typeKey = settlementTypeMeta[rawPlace] ? rawPlace : 'other';
            countsByType.set(typeKey, (countsByType.get(typeKey) || 0) + 1);
        });

        const breakdown = [...countsByType.entries()]
            .map(([type, count]) => ({ type, count, meta: settlementTypeMeta[type] || settlementTypeMeta.other }))
            .sort((a, b) => b.count - a.count || a.meta.name.localeCompare(b.meta.name, 'vi'));

        return {
            name,
            adminLevel,
            total: matched.length,
            breakdown,
            method,
            filterable: adminUnitSet.has(name)
        };
    }

    function createBoundaryPopupContent(boundaryLayer, stats) {
        const container = document.createElement('div');
        container.className = 'boundary-stats';

        const header = document.createElement('div');
        header.className = 'boundary-stats-header';

        const title = document.createElement('h2');
        title.className = 'boundary-stats-title';
        title.textContent = stats.name;
        header.append(title);

        if (stats.adminLevel) {
            const badge = document.createElement('span');
            badge.className = 'boundary-stats-level';
            badge.textContent = stats.adminLevel === '9'
                ? 'Tổ dân phố (cấp 9)'
                : stats.adminLevel === '6'
                    ? 'Phường / Xã (cấp 6)'
                    : `Cấp ${stats.adminLevel}`;
            header.append(badge);
        }
        container.append(header);

        const summary = document.createElement('div');
        summary.className = 'boundary-stats-summary';
        const totalStrong = document.createElement('strong');
        totalStrong.textContent = `${numberFormats.int.format(stats.total)} điểm dân cư`;
        summary.append(totalStrong);

        if (settlementFeatures.length > 0 && stats.total > 0) {
            const share = document.createElement('span');
            share.className = 'boundary-stats-share';
            share.textContent = `${numberFormats.one.format((stats.total / settlementFeatures.length) * 100)}% toàn khu vực`;
            summary.append(share);
        }
        container.append(summary);

        const selectedType = filterControls ? filterControls.typeFilter.value : '';
        if (selectedType) {
            const matchType = stats.breakdown.find((item) => item.type === selectedType);
            const filteredNote = document.createElement('p');
            filteredNote.className = 'boundary-stats-filtered';
            filteredNote.textContent = `Đang lọc "${settlementTypeNames[selectedType] || selectedType}": ${matchType ? matchType.count : 0} điểm`;
            container.append(filteredNote);
        }

        if (stats.breakdown.length > 0) {
            const list = document.createElement('ul');
            list.className = 'boundary-stats-list';
            const maxCount = stats.breakdown[0].count;

            stats.breakdown.forEach(({ count, meta }) => {
                const item = document.createElement('li');
                item.className = 'boundary-stats-item';

                const row = document.createElement('div');
                row.className = 'boundary-stats-row';

                const labelWrap = document.createElement('span');
                labelWrap.className = 'boundary-stats-label';
                const icon = document.createElement('img');
                icon.src = `legend/${meta.image}.png`;
                icon.alt = '';
                icon.width = 14;
                icon.height = 14;
                const labelText = document.createElement('span');
                labelText.textContent = meta.name;
                labelWrap.append(icon, labelText);

                const valueText = document.createElement('span');
                valueText.className = 'boundary-stats-value';
                valueText.textContent = numberFormats.int.format(count);

                row.append(labelWrap, valueText);

                const barTrack = document.createElement('div');
                barTrack.className = 'boundary-stats-bar';
                const barFill = document.createElement('span');
                barFill.style.width = `${Math.max(8, Math.round((count / maxCount) * 100))}%`;
                barFill.style.background = meta.color;
                barTrack.append(barFill);

                item.append(row, barTrack);
                list.append(item);
            });
            container.append(list);
        } else {
            const empty = document.createElement('p');
            empty.className = 'boundary-stats-note';
            empty.textContent = 'Không có điểm dân cư nào trong ranh giới này.';
            container.append(empty);
        }

        const note = document.createElement('p');
        note.className = 'boundary-stats-note';
        note.textContent = stats.method === 'geometry'
            ? 'Thống kê theo các điểm dân cư nằm trong ranh giới tổ dân phố trên bản đồ.'
            : 'Thống kê theo số điểm dân cư có trên bản đồ.';
        container.append(note);

        if (stats.filterable && filterControls) {
            const isFilteredHere = filterControls.adminFilter.value === stats.name;
            const actionBtn = document.createElement('button');
            actionBtn.type = 'button';
            actionBtn.className = `boundary-stats-action${isFilteredHere ? ' is-active' : ''}`;
            actionBtn.textContent = isFilteredHere ? 'Bỏ lọc khu vực này' : 'Lọc điểm khu vực này';
            actionBtn.addEventListener('click', (event) => {
                L.DomEvent.stop(event);
                const nextAdmin = filterControls.adminFilter.value === stats.name ? '' : stats.name;
                filterControls.adminFilter.value = nextAdmin;
                if (nextAdmin && !map.hasLayer(markers)) markers.addTo(map);
                filterControls.updateSettlementFilter();
                const popup = boundaryLayer.getPopup();
                if (popup && popup.isOpen()) {
                    popup.setContent(createBoundaryPopupContent(boundaryLayer, stats));
                    popup.update();
                }
            });
            container.append(actionBtn);
        }

        return container;
    }

    const boundaryStatsMap = new Map();
    layer_Ranh_gioi_hanh_chinh_0.eachLayer((boundaryLayer) => {
        const stats = computeBoundaryStats(boundaryLayer);
        boundaryStatsMap.set(boundaryLayer, stats);
        boundaryLayer.bindPopup(() => createBoundaryPopupContent(boundaryLayer, stats), {
            maxWidth: 300,
            maxHeight: 420,
            className: 'boundary-stats-popup'
        });
    });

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
            layer_Ranh_gioi_hanh_chinh_0.eachLayer((boundaryLayer) => {
                const popup = boundaryLayer.getPopup();
                if (popup && popup.isOpen()) {
                    const stats = boundaryStatsMap.get(boundaryLayer);
                    if (stats) {
                        popup.setContent(createBoundaryPopupContent(boundaryLayer, stats));
                        popup.update();
                    }
                }
            });
            scheduleLabels();
        }
        filterControls = { adminFilter, typeFilter, updateSettlementFilter };

        function focusSearchTarget(target) {
            stopActiveMeasure();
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

    const measurePane = map.createPane('pane_measure');
    measurePane.style.zIndex = 620;
    measurePane.classList.add('measure-pane');
    const measureCommittedLayer = L.layerGroup().addTo(map);
    const measurePreviewLayer = L.layerGroup().addTo(map);
    const measureState = {
        mode: null,
        active: false,
        points: [],
        cursor: null,
        lastClickTime: 0,
        lastClickContainerPoint: null
    };

    function computePathDistance(points) {
        let total = 0;
        for (let i = 1; i < points.length; i++) {
            total += map.distance(points[i - 1], points[i]);
        }
        return total;
    }

    function computePolygonPerimeter(points) {
        if (points.length < 2) return 0;
        let perimeter = computePathDistance(points);
        if (points.length >= 3) {
            perimeter += map.distance(points[points.length - 1], points[0]);
        }
        return perimeter;
    }

    function computeGeodesicArea(points) {
        if (points.length < 3) return 0;
        const rad = Math.PI / 180;
        const radius = 6378137;
        let area = 0;
        for (let i = 0; i < points.length; i++) {
            const p1 = points[i];
            const p2 = points[(i + 1) % points.length];
            area += (p2.lng - p1.lng) * rad * (2 + Math.sin(p1.lat * rad) + Math.sin(p2.lat * rad));
        }
        return Math.abs((area * radius * radius) / 2);
    }

    function segmentsIntersect(a, b, c, d) {
        const ccw = (p1, p2, p3) => (p3.lat - p1.lat) * (p2.lng - p1.lng) > (p2.lat - p1.lat) * (p3.lng - p1.lng);
        return (ccw(a, c, d) !== ccw(b, c, d)) && (ccw(a, b, c) !== ccw(a, b, d));
    }

    function isSelfIntersectingPolygon(points) {
        const n = points.length;
        if (n < 4) return false;
        for (let i = 0; i < n; i++) {
            const a = points[i];
            const b = points[(i + 1) % n];
            for (let j = i + 2; j < n; j++) {
                if (i === 0 && j === n - 1) continue;
                const c = points[j];
                const d = points[(j + 1) % n];
                if (segmentsIntersect(a, b, c, d)) return true;
            }
        }
        return false;
    }

    function formatDistance(meters) {
        if (meters < 1000) {
            const formatted = meters < 100 ? numberFormats.one.format(meters) : numberFormats.int.format(meters);
            return `${formatted} m`;
        }
        return `${numberFormats.two.format(meters / 1000)} km`;
    }

    function formatAreaSummary(sqMeters) {
        const hectares = sqMeters / 10000;
        const sqKm = sqMeters / 1000000;
        if (sqMeters < 1000) {
            return {
                primary: `${numberFormats.three.format(hectares)} ha`,
                secondary: `${numberFormats.int.format(sqMeters)} m²`
            };
        }
        if (hectares < 100) {
            const kmText = sqKm < 0.1 ? numberFormats.three.format(sqKm) : numberFormats.two.format(sqKm);
            return {
                primary: `${numberFormats.two.format(hectares)} ha`,
                secondary: `${kmText} km²`
            };
        }
        return {
            primary: `${numberFormats.two.format(sqKm)} km²`,
            secondary: `${numberFormats.two.format(hectares)} ha`
        };
    }

    function polygonLabelCenter(points) {
        let latSum = 0;
        let lngSum = 0;
        points.forEach((pt) => {
            latSum += pt.lat;
            lngSum += pt.lng;
        });
        return L.latLng(latSum / points.length, lngSum / points.length);
    }

    addControl('topleft', () => {
        const control = L.DomUtil.create('div', 'map-measure');
        control.innerHTML = `
            <div class="measure-buttons" role="group" aria-label="Công cụ đo đạc">
                <button type="button" class="measure-mode-btn" data-mode="distance" aria-pressed="false" title="Đo khoảng cách theo đường vẽ">
                    <span class="measure-btn-icon" aria-hidden="true">↔</span>
                    <span class="measure-btn-text">Đo khoảng cách</span>
                </button>
                <button type="button" class="measure-mode-btn" data-mode="area" aria-pressed="false" title="Khoanh vùng đo diện tích (ha / km²)">
                    <span class="measure-btn-icon" aria-hidden="true">⬠</span>
                    <span class="measure-btn-text">Đo diện tích</span>
                </button>
            </div>
            <div class="measure-card" hidden>
                <div class="measure-card-head">
                    <strong class="measure-card-title"></strong>
                    <span class="measure-card-points"></span>
                </div>
                <p class="measure-card-hint"></p>
                <div class="measure-card-metrics" role="status" aria-live="polite"></div>
                <p class="measure-card-warning" hidden>Các cạnh đang tự cắt nhau — diện tích có thể không chính xác.</p>
                <div class="measure-card-actions">
                    <button type="button" class="measure-undo-btn">Hoàn tác</button>
                    <button type="button" class="measure-finish-btn">Xong</button>
                    <button type="button" class="measure-new-btn" hidden>Đo mới</button>
                    <button type="button" class="measure-clear-btn">Xóa</button>
                </div>
            </div>`;

        L.DomEvent.disableClickPropagation(control);
        L.DomEvent.disableScrollPropagation(control);

        const modeButtons = [...control.querySelectorAll('.measure-mode-btn')];
        const card = control.querySelector('.measure-card');
        const cardTitle = control.querySelector('.measure-card-title');
        const cardPoints = control.querySelector('.measure-card-points');
        const cardHint = control.querySelector('.measure-card-hint');
        const cardMetrics = control.querySelector('.measure-card-metrics');
        const cardWarning = control.querySelector('.measure-card-warning');
        const undoBtn = control.querySelector('.measure-undo-btn');
        const finishBtn = control.querySelector('.measure-finish-btn');
        const newBtn = control.querySelector('.measure-new-btn');
        const clearBtn = control.querySelector('.measure-clear-btn');

        function setMeasuringCursorState(isMeasuring) {
            mapElement.classList.toggle('map-measuring', isMeasuring);
            if (isMeasuring) {
                map.closePopup();
                map.doubleClickZoom.disable();
            } else {
                map.doubleClickZoom.enable();
            }
        }

        function updateMeasureUI() {
            const { mode, active, points, cursor } = measureState;
            const minPoints = mode === 'area' ? 3 : 2;
            const effectivePoints = active && cursor ? [...points, cursor] : points;

            modeButtons.forEach((btn) => {
                const isSelected = btn.dataset.mode === mode;
                btn.classList.toggle('is-active', isSelected && active);
                btn.classList.toggle('is-selected', isSelected && !active && points.length > 0);
                btn.setAttribute('aria-pressed', String(isSelected && active));
            });

            if (!mode) {
                card.hidden = true;
                return;
            }

            card.hidden = false;
            cardTitle.textContent = mode === 'distance' ? 'Đo khoảng cách' : 'Đo diện tích';
            cardPoints.textContent = `${points.length} điểm`;

            if (active) {
                cardHint.textContent = mode === 'distance'
                    ? 'Bấm các điểm trên bản đồ · Nhấp đúp hoặc bấm Xong để kết thúc.'
                    : points.length >= 3
                        ? 'Bấm điểm đầu, nhấp đúp hoặc bấm Xong để khép vùng.'
                        : 'Bấm ít nhất 3 điểm trên bản đồ để khoanh vùng đo diện tích.';
            } else {
                cardHint.textContent = 'Đã hoàn tất lượt đo. Bấm Đo mới hoặc Xóa để ẩn hình đo.';
            }

            cardMetrics.replaceChildren();
            let selfIntersects = false;

            if (mode === 'distance') {
                if (effectivePoints.length >= 2) {
                    const totalDist = computePathDistance(effectivePoints);
                    const primary = document.createElement('div');
                    primary.className = 'measure-metric-primary';
                    primary.textContent = formatDistance(totalDist);
                    cardMetrics.append(primary);

                    if (points.length >= 2 && active && cursor) {
                        const segDist = map.distance(points[points.length - 1], cursor);
                        const secondary = document.createElement('div');
                        secondary.className = 'measure-metric-sub';
                        secondary.textContent = `Đoạn hiện tại: ${formatDistance(segDist)}`;
                        cardMetrics.append(secondary);
                    } else if (points.length >= 2) {
                        const secondary = document.createElement('div');
                        secondary.className = 'measure-metric-sub';
                        secondary.textContent = `${points.length - 1} đoạn thẳng · ${numberFormats.int.format(totalDist)} m`;
                        cardMetrics.append(secondary);
                    }
                } else {
                    const placeholder = document.createElement('div');
                    placeholder.className = 'measure-metric-sub';
                    placeholder.textContent = points.length === 0 ? 'Chưa chọn điểm bắt đầu.' : 'Chọn thêm ít nhất 1 điểm nữa.';
                    cardMetrics.append(placeholder);
                }
            } else if (mode === 'area') {
                if (effectivePoints.length >= 3) {
                    const areaSqM = computeGeodesicArea(effectivePoints);
                    const perimeter = computePolygonPerimeter(effectivePoints);
                    const formatted = formatAreaSummary(areaSqM);
                    selfIntersects = isSelfIntersectingPolygon(effectivePoints);

                    const primary = document.createElement('div');
                    primary.className = 'measure-metric-primary';
                    primary.textContent = `${formatted.primary} (${formatted.secondary})`;
                    cardMetrics.append(primary);

                    const secondary = document.createElement('div');
                    secondary.className = 'measure-metric-sub';
                    secondary.textContent = `Chu vi: ${formatDistance(perimeter)}`;
                    cardMetrics.append(secondary);
                } else {
                    const placeholder = document.createElement('div');
                    placeholder.className = 'measure-metric-sub';
                    placeholder.textContent = `Cần thêm ${3 - points.length} điểm để tính diện tích.`;
                    cardMetrics.append(placeholder);
                }
            }

            cardWarning.hidden = !selfIntersects;
            undoBtn.hidden = !active;
            undoBtn.disabled = points.length === 0;
            finishBtn.hidden = !active;
            finishBtn.disabled = points.length < minPoints;
            newBtn.hidden = active;
        }

        function renderMeasureCommitted() {
            measureCommittedLayer.clearLayers();
            const { mode, active, points } = measureState;
            if (!mode) return;

            if (mode === 'distance') {
                if (points.length >= 2) {
                    L.polyline(points, {
                        pane: 'pane_measure',
                        color: '#16654e',
                        weight: 3,
                        opacity: 0.95,
                        interactive: false
                    }).addTo(measureCommittedLayer);

                    if (!active) {
                        L.tooltip({
                            permanent: true,
                            direction: 'top',
                            offset: [0, -10],
                            className: 'measure-map-label',
                            interactive: false
                        })
                            .setLatLng(points[points.length - 1])
                            .setContent(formatDistance(computePathDistance(points)))
                            .addTo(measureCommittedLayer);
                    }
                }
            } else if (mode === 'area') {
                if (points.length >= 3) {
                    L.polygon(points, {
                        pane: 'pane_measure',
                        color: '#16654e',
                        weight: 2.5,
                        fillColor: '#16654e',
                        fillOpacity: 0.18,
                        interactive: false
                    }).addTo(measureCommittedLayer);

                    if (!active) {
                        const formatted = formatAreaSummary(computeGeodesicArea(points));
                        L.tooltip({
                            permanent: true,
                            direction: 'center',
                            offset: [0, 0],
                            className: 'measure-map-label',
                            interactive: false
                        })
                            .setLatLng(polygonLabelCenter(points))
                            .setContent(`${formatted.primary} · ${formatted.secondary}`)
                            .addTo(measureCommittedLayer);
                    }
                } else if (points.length === 2) {
                    L.polyline(points, {
                        pane: 'pane_measure',
                        color: '#16654e',
                        weight: 2.5,
                        interactive: false
                    }).addTo(measureCommittedLayer);
                }
            }

            points.forEach((pt, idx) => {
                const isClosableFirst = active && mode === 'area' && idx === 0 && points.length >= 3;
                const vertex = L.circleMarker(pt, {
                    pane: 'pane_measure',
                    radius: isClosableFirst ? 7 : 4.5,
                    color: '#16654e',
                    weight: isClosableFirst ? 2.5 : 2,
                    fillColor: isClosableFirst ? '#d1fae5' : '#ffffff',
                    fillOpacity: 1,
                    interactive: isClosableFirst,
                    className: isClosableFirst ? 'measure-vertex-first' : 'measure-vertex'
                }).addTo(measureCommittedLayer);

                if (isClosableFirst) {
                    vertex.on('click', (event) => {
                        L.DomEvent.stop(event);
                        finishMeasure();
                    });
                }
            });
        }

        function renderMeasurePreview() {
            measurePreviewLayer.clearLayers();
            const { mode, active, points, cursor } = measureState;
            if (!mode || !active) return;

            const effectivePoints = cursor ? [...points, cursor] : points;

            if (mode === 'distance') {
                if (cursor && points.length >= 1) {
                    L.polyline([points[points.length - 1], cursor], {
                        pane: 'pane_measure',
                        color: '#16654e',
                        weight: 2,
                        dashArray: '6, 6',
                        opacity: 0.75,
                        interactive: false
                    }).addTo(measurePreviewLayer);
                }
                if (effectivePoints.length >= 2) {
                    const anchor = cursor || points[points.length - 1];
                    L.tooltip({
                        permanent: true,
                        direction: 'top',
                        offset: [0, -10],
                        className: 'measure-map-label',
                        interactive: false
                    })
                        .setLatLng(anchor)
                        .setContent(formatDistance(computePathDistance(effectivePoints)))
                        .addTo(measurePreviewLayer);
                }
            } else if (mode === 'area') {
                if (cursor && points.length >= 1) {
                    if (points.length >= 2) {
                        L.polygon(effectivePoints, {
                            pane: 'pane_measure',
                            color: '#16654e',
                            weight: 2,
                            dashArray: '6, 6',
                            opacity: 0.75,
                            fillColor: '#16654e',
                            fillOpacity: 0.1,
                            interactive: false
                        }).addTo(measurePreviewLayer);
                    } else {
                        L.polyline([points[0], cursor], {
                            pane: 'pane_measure',
                            color: '#16654e',
                            weight: 2,
                            dashArray: '6, 6',
                            opacity: 0.75,
                            interactive: false
                        }).addTo(measurePreviewLayer);
                    }
                }
                if (effectivePoints.length >= 3) {
                    const formatted = formatAreaSummary(computeGeodesicArea(effectivePoints));
                    const labelPos = cursor || polygonLabelCenter(points);
                    L.tooltip({
                        permanent: true,
                        direction: cursor ? 'top' : 'center',
                        offset: cursor ? [0, -10] : [0, 0],
                        className: 'measure-map-label',
                        interactive: false
                    })
                        .setLatLng(labelPos)
                        .setContent(`${formatted.primary} · ${formatted.secondary}`)
                        .addTo(measurePreviewLayer);
                }
            }
        }

        function refreshMeasure() {
            renderMeasureCommitted();
            renderMeasurePreview();
            updateMeasureUI();
        }

        function startMeasure(mode) {
            measureState.mode = mode;
            measureState.active = true;
            measureState.points = [];
            measureState.cursor = null;
            measureState.lastClickTime = 0;
            measureState.lastClickContainerPoint = null;
            setMeasuringCursorState(true);
            refreshMeasure();
        }

        function finishMeasure() {
            if (!measureState.active) return;
            const minPoints = measureState.mode === 'area' ? 3 : 2;
            if (measureState.points.length < minPoints) return;
            measureState.active = false;
            measureState.cursor = null;
            setMeasuringCursorState(false);
            refreshMeasure();
        }

        function clearMeasure() {
            measureState.mode = null;
            measureState.active = false;
            measureState.points = [];
            measureState.cursor = null;
            setMeasuringCursorState(false);
            measureCommittedLayer.clearLayers();
            measurePreviewLayer.clearLayers();
            updateMeasureUI();
        }

        stopActiveMeasure = () => {
            if (!measureState.active) return;
            const minPoints = measureState.mode === 'area' ? 3 : 2;
            if (measureState.points.length >= minPoints) {
                finishMeasure();
            } else {
                clearMeasure();
            }
        };

        modeButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetMode = btn.dataset.mode;
                if (measureState.mode === targetMode && measureState.active) {
                    stopActiveMeasure();
                } else {
                    startMeasure(targetMode);
                }
            });
        });

        undoBtn.addEventListener('click', () => {
            if (!measureState.active || !measureState.points.length) return;
            measureState.points.pop();
            refreshMeasure();
        });

        finishBtn.addEventListener('click', finishMeasure);
        newBtn.addEventListener('click', () => {
            if (measureState.mode) startMeasure(measureState.mode);
        });
        clearBtn.addEventListener('click', clearMeasure);

        map.on('click', (event) => {
            if (!measureState.active) return;
            const now = Date.now();
            const containerPt = event.containerPoint;
            if (measureState.mode === 'area' && measureState.points.length >= 3) {
                const firstScreenPt = map.latLngToContainerPoint(measureState.points[0]);
                if (Math.hypot(containerPt.x - firstScreenPt.x, containerPt.y - firstScreenPt.y) <= 10) {
                    finishMeasure();
                    return;
                }
            }
            if (measureState.points.length > 0 && measureState.lastClickContainerPoint) {
                const dx = containerPt.x - measureState.lastClickContainerPoint.x;
                const dy = containerPt.y - measureState.lastClickContainerPoint.y;
                if (Math.hypot(dx, dy) < 10 && now - measureState.lastClickTime < 400) {
                    return;
                }
            }
            measureState.lastClickTime = now;
            measureState.lastClickContainerPoint = containerPt;
            measureState.points.push(event.latlng);
            refreshMeasure();
        });

        map.on('mousemove', (event) => {
            if (!measureState.active || measureState.points.length === 0) return;
            measureState.cursor = event.latlng;
            renderMeasurePreview();
            updateMeasureUI();
        });

        mapElement.addEventListener('mouseleave', () => {
            if (!measureState.active || !measureState.cursor) return;
            measureState.cursor = null;
            renderMeasurePreview();
            updateMeasureUI();
        });

        map.on('dblclick', (event) => {
            if (!measureState.active) return;
            L.DomEvent.stop(event);
            finishMeasure();
        });

        document.addEventListener('keydown', (event) => {
            if (!measureState.mode) return;
            const activeTag = document.activeElement && document.activeElement.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

            if (event.key === 'Escape') {
                clearMeasure();
            } else if (measureState.active && event.key === 'Enter') {
                finishMeasure();
            } else if (measureState.active && (event.key === 'Backspace' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z'))) {
                if (measureState.points.length > 0) {
                    event.preventDefault();
                    measureState.points.pop();
                    refreshMeasure();
                }
            }
        });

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
