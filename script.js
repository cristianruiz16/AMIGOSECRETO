/*
Inventario SPA (Vanilla JS)
- Productos: registro y edición (código, nombre, categoría, precio, proveedor, stock, mínimo)
- Stock: entradas y salidas, control de mínimos
- Usuarios y roles: admin, empleado, lectura
- Reportes: ventas (demo), movimientos, bajos en stock
- Extras: facturación (demo), compras (demo), notificaciones (bajo stock)
Persistencia: localStorage
*/

const STORAGE_KEYS = {
    products: "inv_products",
    movements: "inv_movements",
    users: "inv_users",
    sales: "inv_sales",
    role: "inv_role"
};

const permissionsByRole = {
    admin: {
        manageUsers: true,
        manageProducts: true,
        deleteProducts: true,
        createMovements: true,
        viewReports: true,
        billing: true
    },
    empleado: {
        manageUsers: false,
        manageProducts: true,
        deleteProducts: false,
        createMovements: true,
        viewReports: true,
        billing: true
    },
    lectura: {
        manageUsers: false,
        manageProducts: false,
        deleteProducts: false,
        createMovements: false,
        viewReports: true,
        billing: false
    }
};

let state = {
    products: [],
    movements: [],
    users: [],
    sales: [],
    currentRole: "admin"
};

function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
}

function writeStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function initializeState() {
    state.products = readStorage(STORAGE_KEYS.products, []);
    state.movements = readStorage(STORAGE_KEYS.movements, []);
    state.users = readStorage(STORAGE_KEYS.users, []);
    state.sales = readStorage(STORAGE_KEYS.sales, []);
    state.currentRole = readStorage(STORAGE_KEYS.role, "admin");

    if (state.users.length === 0) {
        state.users = [
            { id: generateId(), username: "admin", role: "admin" },
            { id: generateId(), username: "empleado", role: "empleado" },
            { id: generateId(), username: "lectura", role: "lectura" }
        ];
    }

    if (state.products.length === 0) {
        state.products = [
            { id: generateId(), code: "P-001", name: "Cuaderno A5", category: "Papelería", price: 3.5, supplier: "OfficeCo", minStock: 10, stock: 25 },
            { id: generateId(), code: "P-002", name: "Lápiz HB", category: "Papelería", price: 0.5, supplier: "OfficeCo", minStock: 50, stock: 40 }
        ];
    }

    persistAll();
}

function persistAll() {
    writeStorage(STORAGE_KEYS.products, state.products);
    writeStorage(STORAGE_KEYS.movements, state.movements);
    writeStorage(STORAGE_KEYS.users, state.users);
    writeStorage(STORAGE_KEYS.sales, state.sales);
    writeStorage(STORAGE_KEYS.role, state.currentRole);
}

function generateId() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function setRole(role) {
    state.currentRole = role;
    writeStorage(STORAGE_KEYS.role, role);
    const roleBtn = document.getElementById("roleBtn");
    if (roleBtn) roleBtn.textContent = `Rol: ${capitalize(role)} ▾`;
    updateRoleVisibility();
    onRouteChange();
    showToast(`Rol activo: ${capitalize(role)}`);
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function can(permission) {
    const role = state.currentRole;
    return Boolean(permissionsByRole[role] && permissionsByRole[role][permission]);
}

function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.add("hidden"), 2500);
}

function updateRoleVisibility() {
    const adminOnly = document.querySelectorAll(".role-admin-only");
    adminOnly.forEach(el => {
        el.style.display = state.currentRole === "admin" ? "inline-flex" : "none";
    });
}

function mountCommonUi() {
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const btn = document.getElementById("roleBtn");
    const menu = document.getElementById("roleMenu");
    if (btn && menu) {
        btn.addEventListener("click", () => menu.classList.toggle("hidden"));
        document.addEventListener("click", (e) => {
            if (!menu.contains(e.target) && e.target !== btn) menu.classList.add("hidden");
        });
        menu.querySelectorAll("[data-role]").forEach(item => {
            item.addEventListener("click", () => {
                setRole(item.getAttribute("data-role"));
                menu.classList.add("hidden");
            });
        });
    }
}

function onRouteChange() {
    const route = location.hash || "#/dashboard";
    const outlet = document.getElementById("app");
    if (!outlet) return;
    const routes = {
        "#/dashboard": renderDashboard,
        "#/productos": renderProductos,
        "#/stock": renderStock,
        "#/usuarios": renderUsuarios,
        "#/reportes": renderReportes,
        "#/facturacion": renderFacturacion,
        "#/compras": renderCompras,
        "#/notificaciones": renderNotificaciones
    };
    const render = routes[route] || renderDashboard;
    render(outlet);
}

function renderDashboard(container) {
    const low = getLowStockProducts();
    const today = new Date().toISOString().slice(0, 10);
    const todayMoves = state.movements.filter(m => (m.date || "").slice(0,10) === today).length;
    container.innerHTML = `
        <div class="grid grid-3">
            <div class="card kpi">
                <div class="value">${state.products.length}</div>
                <div class="label">Productos</div>
            </div>
            <div class="card kpi">
                <div class="value">${low.length}</div>
                <div class="label">Bajos en stock</div>
            </div>
            <div class="card kpi">
                <div class="value">${todayMoves}</div>
                <div class="label">Movimientos hoy</div>
            </div>
        </div>
        <div class="grid grid-2" style="margin-top:16px;">
            <div class="card">
                <h3 class="section-title">Accesos rápidos</h3>
                <div class="toolbar">
                    <a class="btn" href="#/productos">Gestionar productos</a>
                    <a class="btn" href="#/stock">Registrar movimiento</a>
                </div>
            </div>
            <div class="card">
                <h3 class="section-title">Alertas</h3>
                ${low.length === 0 ? `<div class="muted">Sin alertas</div>` : low.map(p => `<div><span class="badge danger">Bajo</span> ${p.code} - ${p.name} (${p.stock}/${p.minStock})</div>`).join("")}
            </div>
        </div>
    `;
}

function renderProductos(container) {
    const canManage = can("manageProducts");
    const canDelete = can("deleteProducts");
    container.innerHTML = `
        <div class="toolbar">
            <h2 class="section-title">Productos</h2>
            ${canManage ? `<button id="btnNewProduct" class="btn">Nuevo producto</button>` : ""}
        </div>
        <div class="card" style="margin-bottom:12px;">
            <form id="productForm">
                <div>
                    <label>Código</label>
                    <input id="p_code" required ${!canManage ? "disabled" : ""}>
                </div>
                <div>
                    <label>Nombre</label>
                    <input id="p_name" required ${!canManage ? "disabled" : ""}>
                </div>
                <div>
                    <label>Categoría</label>
                    <input id="p_category" required ${!canManage ? "disabled" : ""}>
                </div>
                <div>
                    <label>Proveedor</label>
                    <input id="p_supplier" required ${!canManage ? "disabled" : ""}>
                </div>
                <div>
                    <label>Precio</label>
                    <input id="p_price" type="number" min="0" step="0.01" required ${!canManage ? "disabled" : ""}>
                </div>
                <div>
                    <label>Stock inicial</label>
                    <input id="p_stock" type="number" min="0" step="1" required ${!canManage ? "disabled" : ""}>
                </div>
                <div>
                    <label>Mínimo</label>
                    <input id="p_min" type="number" min="0" step="1" required ${!canManage ? "disabled" : ""}>
                </div>
                <div style="align-self:end;">
                    ${canManage ? `<button class="btn" type="submit">Guardar</button>` : ""}
                </div>
            </form>
        </div>
        <div class="card">
            <table>
                <thead>
                    <tr>
                        <th>Código</th>
                        <th>Nombre</th>
                        <th>Categoría</th>
                        <th>Proveedor</th>
                        <th>Precio</th>
                        <th>Stock</th>
                        <th>Mínimo</th>
                        ${canManage ? `<th>Acciones</th>` : ""}
                    </tr>
                </thead>
                <tbody id="productsBody"></tbody>
            </table>
        </div>
    `;

    const form = document.getElementById("productForm");
    if (form && canManage) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const payload = {
                code: document.getElementById("p_code").value.trim(),
                name: document.getElementById("p_name").value.trim(),
                category: document.getElementById("p_category").value.trim(),
                supplier: document.getElementById("p_supplier").value.trim(),
                price: parseFloat(document.getElementById("p_price").value),
                stock: parseInt(document.getElementById("p_stock").value, 10),
                minStock: parseInt(document.getElementById("p_min").value, 10)
            };
            const exists = state.products.some(p => p.code.toLowerCase() === payload.code.toLowerCase());
            if (exists) { showToast("El código ya existe"); return; }
            if (!(payload.code && payload.name) || isNaN(payload.price) || isNaN(payload.stock) || isNaN(payload.minStock)) { showToast("Completa el formulario"); return; }
            payload.id = generateId();
            state.products.push(payload);
            persistAll();
            renderProductsBody(canManage, canDelete);
            form.reset();
            showToast("Producto guardado");
        });
    }

    renderProductsBody(canManage, canDelete);
}

function renderProductsBody(canManage, canDelete) {
    const tbody = document.getElementById("productsBody");
    if (!tbody) return;
    tbody.innerHTML = state.products.map(p => {
        const low = p.stock <= p.minStock;
        return `
            <tr data-id="${p.id}">
                <td>${p.code}</td>
                <td>${p.name}</td>
                <td>${p.category}</td>
                <td>${p.supplier}</td>
                <td>$${Number(p.price).toFixed(2)}</td>
                <td>${p.stock} ${low ? `<span class="badge danger">Bajo</span>` : ``}</td>
                <td>${p.minStock}</td>
                ${canManage ? `<td class="table-actions">
                    <button class="btn-ghost" data-action="edit">Editar</button>
                    ${canDelete ? `<button class="btn-danger" data-action="delete">Eliminar</button>` : ""}
                </td>` : ""}
            </tr>
        `;
    }).join("");

    if (canManage) {
        tbody.querySelectorAll("[data-action]").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const tr = e.target.closest("tr");
                const id = tr.getAttribute("data-id");
                const action = e.target.getAttribute("data-action");
                if (action === "edit") return inlineEditProduct(id, tr);
                if (action === "delete") return deleteProductById(id);
            });
        });
    }
}

function inlineEditProduct(id, rowEl) {
    const product = state.products.find(p => p.id === id);
    if (!product) return;
    rowEl.innerHTML = `
        <td><input id="e_code" value="${product.code}"></td>
        <td><input id="e_name" value="${product.name}"></td>
        <td><input id="e_category" value="${product.category}"></td>
        <td><input id="e_supplier" value="${product.supplier}"></td>
        <td><input id="e_price" type="number" step="0.01" value="${product.price}"></td>
        <td><input id="e_stock" type="number" step="1" value="${product.stock}"></td>
        <td><input id="e_min" type="number" step="1" value="${product.minStock}"></td>
        <td class="table-actions">
            <button class="btn" id="e_save">Guardar</button>
            <button class="btn-ghost" id="e_cancel">Cancelar</button>
        </td>
    `;
    rowEl.querySelector("#e_save").addEventListener("click", () => {
        const edited = {
            code: rowEl.querySelector("#e_code").value.trim(),
            name: rowEl.querySelector("#e_name").value.trim(),
            category: rowEl.querySelector("#e_category").value.trim(),
            supplier: rowEl.querySelector("#e_supplier").value.trim(),
            price: parseFloat(rowEl.querySelector("#e_price").value),
            stock: parseInt(rowEl.querySelector("#e_stock").value, 10),
            minStock: parseInt(rowEl.querySelector("#e_min").value, 10)
        };
        const duplicate = state.products.some(p => p.id !== id && p.code.toLowerCase() === edited.code.toLowerCase());
        if (duplicate) { showToast("Código duplicado"); return; }
        Object.assign(product, edited);
        persistAll();
        renderProductsBody(can("manageProducts"), can("deleteProducts"));
        showToast("Producto actualizado");
    });
    rowEl.querySelector("#e_cancel").addEventListener("click", () => {
        renderProductsBody(can("manageProducts"), can("deleteProducts"));
    });
}

function deleteProductById(id) {
    if (!can("deleteProducts")) return;
    state.products = state.products.filter(p => p.id !== id);
    state.movements = state.movements.filter(m => m.productId !== id);
    persistAll();
    renderProductsBody(can("manageProducts"), can("deleteProducts"));
    showToast("Producto eliminado");
}

function renderStock(container) {
    const canMove = can("createMovements");
    container.innerHTML = `
        <div class="toolbar">
            <h2 class="section-title">Movimientos de stock</h2>
        </div>
        <div class="card" style="margin-bottom:12px;">
            <form id="moveForm">
                <div>
                    <label>Producto</label>
                    <select id="m_product" ${!canMove ? "disabled" : ""}>
                        ${state.products.map(p => `<option value="${p.id}">${p.code} - ${p.name}</option>`).join("")}
                    </select>
                </div>
                <div>
                    <label>Tipo</label>
                    <select id="m_type" ${!canMove ? "disabled" : ""}>
                        <option value="entrada">Entrada</option>
                        <option value="salida">Salida</option>
                    </select>
                </div>
                <div>
                    <label>Cantidad</label>
                    <input id="m_qty" type="number" min="1" step="1" ${!canMove ? "disabled" : ""}>
                </div>
                <div style="align-self:end;">
                    ${canMove ? `<button class="btn" type="submit">Registrar</button>` : ""}
                </div>
            </form>
        </div>
        <div class="card">
            <table>
                <thead>
                    <tr>
                        <th>Fecha</th>
                        <th>Tipo</th>
                        <th>Producto</th>
                        <th>Cant.</th>
                        <th>Usuario</th>
                    </tr>
                </thead>
                <tbody id="movesBody"></tbody>
            </table>
        </div>
    `;

    const form = document.getElementById("moveForm");
    if (form && canMove) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const productId = document.getElementById("m_product").value;
            const type = document.getElementById("m_type").value;
            const qty = parseInt(document.getElementById("m_qty").value, 10);
            const product = state.products.find(p => p.id === productId);
            if (!product || !qty || qty <= 0) { showToast("Datos inválidos"); return; }
            if (type === "salida" && product.stock < qty) { showToast("Stock insuficiente"); return; }
            product.stock = type === "entrada" ? product.stock + qty : product.stock - qty;
            const movement = { id: generateId(), type, productId, quantity: qty, date: new Date().toISOString(), user: state.currentRole };
            state.movements.unshift(movement);
            persistAll();
            renderMovesBody();
            showToast("Movimiento registrado");
        });
    }

    renderMovesBody();
}

function renderMovesBody() {
    const tbody = document.getElementById("movesBody");
    if (!tbody) return;
    tbody.innerHTML = state.movements.map(m => {
        const p = state.products.find(x => x.id === m.productId);
        return `
            <tr>
                <td>${new Date(m.date).toLocaleString()}</td>
                <td>${capitalize(m.type)}</td>
                <td>${p ? `${p.code} - ${p.name}` : "(eliminado)"}</td>
                <td>${m.quantity}</td>
                <td>${m.user}</td>
            </tr>
        `;
    }).join("");
}

function renderUsuarios(container) {
    if (!can("manageUsers")) {
        container.innerHTML = `<div class="card">No tienes permisos para gestionar usuarios.</div>`;
        return;
    }
    container.innerHTML = `
        <div class="toolbar">
            <h2 class="section-title">Usuarios y roles</h2>
        </div>
        <div class="card" style="margin-bottom:12px;">
            <form id="userForm">
                <div>
                    <label>Usuario</label>
                    <input id="u_name" required>
                </div>
                <div>
                    <label>Rol</label>
                    <select id="u_role">
                        <option value="admin">Admin</option>
                        <option value="empleado">Empleado</option>
                        <option value="lectura">Solo lectura</option>
                    </select>
                </div>
                <div style="align-self:end;">
                    <button class="btn" type="submit">Añadir</button>
                </div>
            </form>
        </div>
        <div class="card">
            <table>
                <thead><tr><th>Usuario</th><th>Rol</th><th>Acciones</th></tr></thead>
                <tbody id="usersBody"></tbody>
            </table>
        </div>
    `;
    const form = document.getElementById("userForm");
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const username = document.getElementById("u_name").value.trim();
        const role = document.getElementById("u_role").value;
        if (!username) { showToast("Nombre requerido"); return; }
        if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) { showToast("Usuario ya existe"); return; }
        state.users.push({ id: generateId(), username, role });
        persistAll();
        renderUsersBody();
        form.reset();
        showToast("Usuario añadido");
    });
    renderUsersBody();
}

function renderUsersBody() {
    const tbody = document.getElementById("usersBody");
    if (!tbody) return;
    tbody.innerHTML = state.users.map(u => `
        <tr data-id="${u.id}">
            <td>${u.username}</td>
            <td>
                <select data-role-edit ${u.username === "admin" ? "disabled" : ""}>
                    <option value="admin" ${u.role === "admin" ? "selected" : ""}>Admin</option>
                    <option value="empleado" ${u.role === "empleado" ? "selected" : ""}>Empleado</option>
                    <option value="lectura" ${u.role === "lectura" ? "selected" : ""}>Solo lectura</option>
                </select>
            </td>
            <td class="table-actions">
                <button class="btn-ghost" data-action="set">Guardar</button>
                ${u.username === "admin" ? "" : `<button class="btn-danger" data-action="del">Eliminar</button>`}
            </td>
        </tr>
    `).join("");
    tbody.querySelectorAll("[data-action]").forEach(b => b.addEventListener("click", (e) => {
        const tr = e.target.closest("tr");
        const id = tr.getAttribute("data-id");
        const u = state.users.find(x => x.id === id);
        if (!u) return;
        const action = e.target.getAttribute("data-action");
        if (action === "set") {
            const roleSel = tr.querySelector("[data-role-edit]");
            u.role = roleSel.value;
            persistAll();
            showToast("Rol actualizado");
        } else if (action === "del") {
            state.users = state.users.filter(x => x.id !== id);
            persistAll();
            renderUsersBody();
            showToast("Usuario eliminado");
        }
    }));
}

function renderReportes(container) {
    const low = getLowStockProducts();
    const entradas = state.movements.filter(m => m.type === "entrada").length;
    const salidas = state.movements.filter(m => m.type === "salida").length;
    container.innerHTML = `
        <div class="grid grid-3">
            <div class="card kpi"><div class="value">${state.sales.length}</div><div class="label">Ventas</div></div>
            <div class="card kpi"><div class="value">${entradas}</div><div class="label">Entradas</div></div>
            <div class="card kpi"><div class="value">${salidas}</div><div class="label">Salidas</div></div>
        </div>
        <div class="grid grid-2" style="margin-top:16px;">
            <div class="card">
                <h3 class="section-title">Movimientos recientes</h3>
                <table>
                    <thead><tr><th>Fecha</th><th>Tipo</th><th>Producto</th><th>Cant.</th><th>Usuario</th></tr></thead>
                    <tbody>
                        ${state.movements.slice(0, 20).map(m => {
                            const p = state.products.find(x => x.id === m.productId);
                            return `<tr><td>${new Date(m.date).toLocaleString()}</td><td>${capitalize(m.type)}</td><td>${p ? p.name : "(eliminado)"}</td><td>${m.quantity}</td><td>${m.user}</td></tr>`;
                        }).join("")}
                    </tbody>
                </table>
            </div>
            <div class="card">
                <h3 class="section-title">Productos bajos en stock</h3>
                ${low.length === 0 ? `<div class="muted">Ninguno</div>` : `
                    <table>
                        <thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th></tr></thead>
                        <tbody>
                            ${low.map(p => `<tr><td>${p.code} - ${p.name}</td><td>${p.stock}</td><td>${p.minStock}</td></tr>`).join("")}
                        </tbody>
                    </table>
                `}
            </div>
        </div>
    `;
}

function renderFacturacion(container) {
    if (!can("billing")) {
        container.innerHTML = `<div class="card">No tienes permisos para facturación.</div>`;
        return;
    }
    container.innerHTML = `
        <div class="toolbar">
            <h2 class="section-title">Facturación (demo)</h2>
        </div>
        <div class="card">
            <form id="saleForm">
                <div>
                    <label>Producto</label>
                    <select id="s_product">
                        ${state.products.map(p => `<option value="${p.id}">${p.code} - ${p.name} ($${p.price.toFixed(2)})</option>`).join("")}
                    </select>
                </div>
                <div>
                    <label>Cantidad</label>
                    <input id="s_qty" type="number" min="1" step="1">
                </div>
                <div style="align-self:end"><button class="btn" type="submit">Generar factura</button></div>
            </form>
        </div>
        <div class="card" style="margin-top:12px;">
            <h3 class="section-title">Ventas realizadas</h3>
            <table>
                <thead><tr><th>Fecha</th><th>Producto</th><th>Cant.</th><th>Total</th></tr></thead>
                <tbody id="salesBody"></tbody>
            </table>
        </div>
    `;
    const form = document.getElementById("saleForm");
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const productId = document.getElementById("s_product").value;
        const qty = parseInt(document.getElementById("s_qty").value, 10);
        const product = state.products.find(p => p.id === productId);
        if (!product || !qty || qty <= 0) { showToast("Datos inválidos"); return; }
        if (product.stock < qty) { showToast("Stock insuficiente"); return; }
        product.stock -= qty;
        const total = qty * product.price;
        state.sales.unshift({ id: generateId(), productId, qty, total, date: new Date().toISOString() });
        state.movements.unshift({ id: generateId(), type: "salida", productId, quantity: qty, date: new Date().toISOString(), user: state.currentRole });
        persistAll();
        renderSalesBody();
        showToast("Factura generada");
    });
    renderSalesBody();
}

function renderSalesBody() {
    const tbody = document.getElementById("salesBody");
    if (!tbody) return;
    tbody.innerHTML = state.sales.map(s => {
        const p = state.products.find(x => x.id === s.productId);
        return `<tr><td>${new Date(s.date).toLocaleString()}</td><td>${p ? p.name : "(eliminado)"}</td><td>${s.qty}</td><td>$${s.total.toFixed(2)}</td></tr>`;
    }).join("");
}

function renderCompras(container) {
    container.innerHTML = `
        <div class="toolbar">
            <h2 class="section-title">Integración con compras (demo)</h2>
        </div>
        <div class="card">
            <div class="muted">Simula recepciones de compras como entradas de stock.</div>
            <div style="margin-top:10px;">
                <button class="btn" id="demoBuy">Simular compra (x10 al primer producto)</button>
            </div>
        </div>
    `;
    const btn = document.getElementById("demoBuy");
    if (btn) btn.addEventListener("click", () => {
        const p = state.products[0];
        if (!p) { showToast("No hay productos"); return; }
        p.stock += 10;
        state.movements.unshift({ id: generateId(), type: "entrada", productId: p.id, quantity: 10, date: new Date().toISOString(), user: state.currentRole });
        persistAll();
        showToast("Compra registrada");
    });
}

function renderNotificaciones(container) {
    const low = getLowStockProducts();
    container.innerHTML = `
        <div class="toolbar"><h2 class="section-title">Notificaciones</h2></div>
        <div class="card">
            ${low.length === 0 ? `<div class="muted">Sin notificaciones</div>` : low.map(p => `<div><span class="badge danger">Bajo stock</span> ${p.code} - ${p.name} (${p.stock}/${p.minStock})</div>`).join("")}
        </div>
    `;
}

function getLowStockProducts() {
    return state.products.filter(p => p.stock <= p.minStock);
}

window.addEventListener("hashchange", onRouteChange);

document.addEventListener("DOMContentLoaded", () => {
    initializeState();
    mountCommonUi();
    updateRoleVisibility();
    onRouteChange();
});

