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
    };

    request.onerror = (e) => {
        console.error("Error al abrir IndexedDB", e.target.error);
    };
};