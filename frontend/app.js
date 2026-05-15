const form = document.getElementById('form');

async function carregarUsuarios() {

  const response = await fetch('/api/usuarios');

  const usuarios = await response.json();

  const div = document.getElementById('usuarios');

  div.innerHTML = '';

  usuarios.forEach(usuario => {

    div.innerHTML += `

      <div class="card">

        <h3>${usuario.nome}</h3>

        <p>${usuario.email}</p>

      </div>
    `;
  });
}


form.addEventListener('submit', async (e) => {

  e.preventDefault();

  const nome = document.getElementById('nome').value;

  const email = document.getElementById('email').value;

  await fetch('/api/usuarios', {

    method: 'POST',

    headers: {

      'Content-Type': 'application/json'
    },

    body: JSON.stringify({

      nome,
      email
    })
  });

  carregarUsuarios();
});

carregarUsuarios();
