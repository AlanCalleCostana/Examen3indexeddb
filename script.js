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
        cargarUsuariosEnSelect();

        document.getElementById("agregar-usuario").addEventListener("click", agregarUsuario);
        document.getElementById("agregar-tarea").addEventListener("click", agregarTarea);
        document.getElementById("usuario-tarea").addEventListener("change", mostrarDescripcionUsuario);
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

function actualizarTareasPorUsuario(usuarioActualizado) {
    const tx = db.transaction("tareas", "readwrite");
    const store = tx.objectStore("tareas");

    store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
            const tarea = cursor.value;
            if (tarea.usuario === usuarioActualizado.nombre) {
                tarea.descripcion = usuarioActualizado.descripcion;
                store.put(tarea);
            }
            cursor.continue();
        }
    };

    tx.oncomplete = mostrarTareas;
}

function cargarUsuariosEnSelect() {
    const select = document.getElementById("usuario-tarea");
    select.innerHTML = "<option value=''>Selecciona un usuario</option>";

    const tx = db.transaction("usuarios", "readonly");
    const store = tx.objectStore("usuarios");

    store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
            const option = document.createElement("option");
            option.value = cursor.value.id;
            option.textContent = cursor.value.nombre;
            option.dataset.descripcion = cursor.value.descripcion;
            select.appendChild(option);
            cursor.continue();
        }
    };
}

function mostrarDescripcionUsuario() {
    const select = document.getElementById("usuario-tarea");
    const inputDesc = document.getElementById("descripcion-tarea");

    const idUsuario = Number(select.value);
    if (!idUsuario) {
        inputDesc.value = "aqui la descripcion del usuario";
        return;
    }

    const tx = db.transaction("usuarios", "readonly");
    const store = tx.objectStore("usuarios");
    const request = store.get(idUsuario);

    request.onsuccess = () => {
        if (request.result) {
            inputDesc.value = request.result.descripcion;
        }
    };
}

function agregarTarea() {
    const titulo = document.getElementById("titulo-tarea").value.trim();
    const descripcion = document.getElementById("descripcion-tarea").value.trim();
    const select = document.getElementById("usuario-tarea");
    const idUsuario = Number(select.value);
    const usuarioNombre = select.options[select.selectedIndex]?.textContent || "";

    if (!titulo || !idUsuario) {
        alert("Debes ingresar un título y seleccionar un usuario");
        return;
    }

    const tx = db.transaction("tareas", "readwrite");
    const store = tx.objectStore("tareas");
    store.add({ titulo, descripcion, usuario: usuarioNombre });

    tx.oncomplete = () => {
        console.log("Tarea agregada correctamente");
        document.getElementById("titulo-tarea").value = "";
        mostrarTareas();
    };
}

function mostrarTareas() {
    const tbody = document.querySelector("#lista-tareas tbody");
    tbody.innerHTML = "";

    const tx = db.transaction("tareas", "readonly");
    const store = tx.objectStore("tareas");

    store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
            const { id, titulo, descripcion } = cursor.value;

            const fila = document.createElement("tr");
            fila.innerHTML = `
        <td>${titulo}</td>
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
        document.querySelectorAll(".btn-eliminar").forEach(btn => btn.addEventListener("click", eliminarTarea));
        document.querySelectorAll(".btn-actualizar").forEach(btn => btn.addEventListener("click", actualizarTarea));
    };
}

function agregarTarea() {
    const titulo = document.getElementById("titulo-tarea").value.trim();
    const descripcion = document.getElementById("descripcion-tarea").value.trim();
    const select = document.getElementById("usuario-tarea");
    const idUsuario = Number(select.value);
    const usuarioNombre = select.options[select.selectedIndex]?.textContent || "";

    if (!titulo || !idUsuario) {
        alert("Debes ingresar un titulo y seleccionar un usuario");
        return;
    }

    const tx = db.transaction("tareas", "readwrite");
    const store = tx.objectStore("tareas");
    store.add({ titulo, descripcion, usuario: usuarioNombre });

    tx.oncomplete = () => {
        console.log("Tarea agregada correctamente");
        document.getElementById("titulo-tarea").value = "";
        mostrarTareas();
    };
}

function mostrarTareas() {
    const tbody = document.querySelector("#lista-tareas tbody");
    tbody.innerHTML = "";

    const tx = db.transaction("tareas", "readonly");
    const store = tx.objectStore("tareas");

    store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
            const { id, titulo, descripcion } = cursor.value;

            const fila = document.createElement("tr");
            fila.innerHTML = `
        <td>${titulo}</td>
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
        document.querySelectorAll(".btn-eliminar").forEach(btn => btn.addEventListener("click", eliminarTarea));
        document.querySelectorAll(".btn-actualizar").forEach(btn => btn.addEventListener("click", actualizarTarea));
    };
}

function eliminarTarea(e) {
    const id = Number(e.target.dataset.id);
    const tx = db.transaction("tareas", "readwrite");
    const store = tx.objectStore("tareas");
    store.delete(id);
    tx.oncomplete = mostrarTareas;
}

function actualizarTarea(e) {
    const id = Number(e.target.dataset.id);
    const tx = db.transaction("tareas", "readwrite");
    const store = tx.objectStore("tareas");

    const req = store.get(id);
    req.onsuccess = () => {
        const tarea = req.result;

        const nuevoTitulo = prompt("Editar título:", tarea.titulo);
        if (nuevoTitulo === null) return;
        const nuevaDescripcion = prompt("Editar descripcion:", tarea.descripcion);
        if (nuevaDescripcion === null) return;

        tarea.titulo = nuevoTitulo.trim();
        tarea.descripcion = nuevaDescripcion.trim();

        store.put(tarea);
        tx.oncomplete = mostrarTareas;
    };
}