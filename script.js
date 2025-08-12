let amigos = [];

// Función para agregar nombres
function adicionar() {
    let input = document.getElementById("nombre");
    let nombre = input.value.trim();

    if (nombre === "") {
        alert("Por favor ingresa un nombre");
        return;
    }

    amigos.push(nombre);
    mostrarLista();
    input.value = "";
}

// Mostrar lista de amigos
function mostrarLista() {
    let lista = document.getElementById("lista");
    lista.innerHTML = "";

    amigos.forEach(function(amigo) {
        let li = document.createElement("li");
        li.textContent = amigo;
        lista.appendChild(li);
    });
}

// Sortear un amigo al azar
function sortearAmigo() {
    if (amigos.length === 0) {
        alert("Agrega al menos un nombre antes de sortear");
        return;
    }

    let indice = Math.floor(Math.random() * amigos.length);
    let ganador = amigos[indice];

    document.getElementById("resultado").textContent = "🎉 El amigo secreto es: " + ganador + " 🎉";
}
