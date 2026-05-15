require('dotenv').config();

const express = require('express');

const cors = require('cors');

const { Pool } = require('pg');

const redis = require('redis');

const jwt = require('jsonwebtoken');

const bcrypt = require('bcrypt');

const app = express();

app.use(cors());

app.use(express.json());


// POSTGRES
const pool = new Pool({

  user: process.env.DB_USER,

  host: process.env.DB_HOST,

  database: process.env.DB_NAME,

  password: process.env.DB_PASSWORD,

  port: process.env.DB_PORT
});


// REDIS
const redisClient = redis.createClient({

  socket: {

    host: process.env.REDIS_HOST,

    port: process.env.REDIS_PORT
  }
});


// CONECTAR REDIS
async function conectarRedis() {

  try {

    await redisClient.connect();

    console.log('Redis conectado 🚀');

  } catch (error) {

    console.log(error);
  }
}

conectarRedis();


// CRIAR TABELA
async function criarTabela() {

  await pool.query(`

    CREATE TABLE IF NOT EXISTS usuarios (

      id SERIAL PRIMARY KEY,

      nome TEXT,

      email TEXT UNIQUE,

      senha TEXT

    )
  `);

  console.log('Tabela criada 🚀');
}

criarTabela();


// MIDDLEWARE JWT
function autenticar(req, res, next) {

  const token = req.headers.authorization;

  if (!token) {

    return res.status(401).json({

      erro: 'Token nao enviado'
    });
  }

  try {

    const decoded = jwt.verify(

      token,

      process.env.JWT_SECRET
    );

    req.usuario = decoded;

    next();

  } catch (error) {

    return res.status(401).json({

      erro: 'Token invalido'
    });
  }
}


// GET USERS
app.get('/usuarios', async (req, res) => {

  try {

    const cache = await redisClient.get('usuarios');

    if (cache) {

      console.log('Redis cache 🚀');

      return res.json(JSON.parse(cache));
    }

    const result = await pool.query(

      'SELECT id, nome, email FROM usuarios ORDER BY id'
    );

    await redisClient.set(

      'usuarios',

      JSON.stringify(result.rows)
    );

    console.log('PostgreSQL 🚀');

    res.json(result.rows);

  } catch (error) {

    res.status(500).json({

      erro: error.message
    });
  }
});


// CREATE USER
app.post('/usuarios', async (req, res) => {

  try {

    const { nome, email, senha } = req.body;

    const senhaHash = await bcrypt.hash(senha, 10);

    const result = await pool.query(

      `INSERT INTO usuarios
      (nome, email, senha)
      VALUES ($1, $2, $3)
      RETURNING id, nome, email`,

      [nome, email, senhaHash]
    );

    await redisClient.del('usuarios');

    res.json(result.rows[0]);

  } catch (error) {

    res.status(500).json({

      erro: error.message
    });
  }
});


// LOGIN
app.post('/login', async (req, res) => {

  try {

    const { email, senha } = req.body;

    const result = await pool.query(

      'SELECT * FROM usuarios WHERE email=$1',

      [email]
    );

    const usuario = result.rows[0];

    if (!usuario) {

      return res.status(401).json({

        erro: 'Usuario nao encontrado'
      });
    }

    const senhaValida = await bcrypt.compare(

      senha,

      usuario.senha
    );

    if (!senhaValida) {

      return res.status(401).json({

        erro: 'Senha invalida'
      });
    }

    const token = jwt.sign(

      {

        id: usuario.id,

        email: usuario.email
      },

      process.env.JWT_SECRET,

      {

        expiresIn: '1d'
      }
    );

    res.json({

      token
    });

  } catch (error) {

    res.status(500).json({

      erro: error.message
    });
  }
});


// ROTA PRIVADA
app.get('/perfil', autenticar, (req, res) => {

  res.json({

    mensagem: 'Rota protegida 🚀',

    usuario: req.usuario
  });
});


// START SERVER
app.listen(3000, () => {

  console.log('Backend rodando 🚀');
});
