let db;

window.onload = () => {
    const request = indexedDB.open("baseFlexboxNueva", 1);

    request.onupgradeneeded = (e) => {
        db = e.target.result;

        if (!db.objectStoreNames.contains("usuarios")) {
            const usuariosStore = db.createObjectStore("usuarios", { keyPath: "id", autoIncrement: true });
            usuariosStore.createIndex("nombre", "nombre", { unique: true });
        }

        if (!db.objectStoreNames.contains("tareas")) {
            const tareasStore = db.createObjectStore("tareas", { keyPath: "id", autoIncrement: true });
            tareasStore.createIndex("usuario", "usuario", { unique: false });
        }
    };

    request.onsuccess = (e) => {
        db = e.target.result;
        console.log("Base abierta con exito");
        cargarUsuarios();

        document.getElementById("agregar-usuario").addEventListener("click", agregarUsuario);
    };

    request.onerror = (e) => {
        console.error("Error al abrir IndexedDB", e.target.error);
    };
};

function agregarUsuario(e) {
    e.preventDefault();
    const nombre = document.getElementById("nombre-usuario").value.trim();
    const descripcion = document.getElementById("descripcion-usuario").value.trim();

    if (!nombre || !descripcion) {
        alert("Completa ambos campos de usuario");
        return;
    }

    const tx = db.transaction("usuarios", "readwrite");
    const store = tx.objectStore("usuarios");
    store.add({ nombre, descripcion });

    tx.oncomplete = () => {
        document.getElementById("nombre-usuario").value = "";
        document.getElementById("descripcion-usuario").value = "";
        cargarUsuarios();
        cargarUsuariosEnSelect();
    };
}

function cargarUsuarios() {
    const tbody = document.querySelector("#tabla-usuarios tbody");
    tbody.innerHTML = "";

    const tx = db.transaction("usuarios", "readonly");
    const store = tx.objectStore("usuarios");

    store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
            const { id, nombre, descripcion } = cursor.value;

            const fila = document.createElement("tr");
            fila.innerHTML = `
        <td>${nombre}</td>
        <td>${descripcion}</td>
        <td class="acciones">
          <button class="btn-accion btn-actualizar" data-id="${id}">Actualizar</button>
          <button class="btn-accion btn-eliminar" data-id="${id}">Borrar</button>
        </td>
      `;
            tbody.appendChild(fila);

            cursor.continue();
        }
    };

    tx.oncomplete = () => {
        document.querySelectorAll("#tabla-usuarios .btn-eliminar").forEach(btn =>
            btn.addEventListener("click", eliminarUsuario)
        );
        document.querySelectorAll("#tabla-usuarios .btn-actualizar").forEach(btn =>
            btn.addEventListener("click", actualizarUsuario)
        );
    };
}

function actualizarUsuario(e) {
    const id = Number(e.target.dataset.id);
    const tx = db.transaction("usuarios", "readwrite");
    const store = tx.objectStore("usuarios");
    const req = store.get(id);

    req.onsuccess = () => {
        const usuario = req.result;
        const nuevoNombre = prompt("Editar nombre:", usuario.nombre);
        if (nuevoNombre === null) return;
        const nuevaDescripcion = prompt("Editar descripción:", usuario.descripcion);
        if (nuevaDescripcion === null) return;

        usuario.nombre = nuevoNombre.trim();
        usuario.descripcion = nuevaDescripcion.trim();

        store.put(usuario);

        tx.oncomplete = () => {
            cargarUsuarios();
            cargarUsuariosEnSelect();
            actualizarTareasPorUsuario(usuario);
        };
    };
}

function eliminarUsuario(e) {
    const id = Number(e.target.dataset.id);
    if (!confirm("¿Seguro que deseas eliminar este usuario?")) return;

    const tx = db.transaction("usuarios", "readwrite");
    const store = tx.objectStore("usuarios");
    store.delete(id);

    tx.oncomplete = () => {
        cargarUsuarios();
        cargarUsuariosEnSelect();
    };
}